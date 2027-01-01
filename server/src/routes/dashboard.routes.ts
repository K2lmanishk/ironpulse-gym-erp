import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { addDays, endOfDay, endOfMonth, startOfDay, startOfMonth } from '../utils/helpers';

const router = Router();

let summaryCache: { data: unknown; expiresAt: number } | null = null;
const SUMMARY_TTL_MS = 30_000;

export function invalidateDashboardCache() {
  summaryCache = null;
}

router.get(
  '/summary',
  authenticate,
  requirePermission('dashboard.read'),
  asyncHandler(async (req, res) => {
    const forceRefresh = req.query.refresh === 'true';
    if (!forceRefresh && summaryCache && Date.now() < summaryCache.expiresAt) {
      res.json(summaryCache.data);
      return;
    }

    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const next14 = addDays(now, 14);
    const sixMonthsAgoStart = startOfMonth(new Date(now.getFullYear(), now.getMonth() - 5, 1));
    const fourteenDaysAgoStart = startOfDay(addDays(now, -13));

    const [
      statusCounts,
      newRegistrations,
      todayAttendance,
      currentlyInside,
      monthlyPaymentsAgg,
      pendingMembershipsAgg,
      monthlyRenewals,
      recentTransactions,
      upcomingExpirations,
      planDistributionRaw,
      plans,
      sixMonthPayments,
      allMembersJoinDates,
      fourteenDayAttendance,
    ] = await Promise.all([
      prisma.member.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { id: true },
      }),
      prisma.member.count({ where: { deletedAt: null, createdAt: { gte: monthStart, lte: monthEnd } } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, status: 'ALLOWED' } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, checkOutTime: null, status: 'ALLOWED' } }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { paidAt: { gte: monthStart, lte: monthEnd }, status: { in: ['COMPLETED', 'PARTIAL'] } },
      }),
      prisma.membership.aggregate({
        _sum: { balanceDue: true },
        where: { balanceDue: { gt: 0 }, status: { in: ['ACTIVE', 'FROZEN'] } },
      }),
      prisma.membershipHistory.count({
        where: { action: 'RENEWED', createdAt: { gte: monthStart, lte: monthEnd } },
      }),
      prisma.payment.findMany({
        take: 8,
        orderBy: { paidAt: 'desc' },
        include: { member: { select: { id: true, fullName: true, memberCode: true } } },
      }),
      prisma.membership.findMany({
        where: {
          member: { deletedAt: null },
          status: 'ACTIVE',
          endDate: { gte: todayStart, lte: next14 },
        },
        take: 8,
        orderBy: { endDate: 'asc' },
        include: {
          member: { select: { id: true, fullName: true, memberCode: true, phone: true } },
          plan: { select: { name: true } },
        },
      }),
      prisma.membership.groupBy({
        by: ['planId'],
        where: { status: 'ACTIVE' },
        _count: { id: true },
      }),
      prisma.membershipPlan.findMany({ select: { id: true, name: true } }),
      prisma.payment.findMany({
        where: { paidAt: { gte: sixMonthsAgoStart, lte: monthEnd }, status: { in: ['COMPLETED', 'PARTIAL'] } },
        select: { paidAt: true, amount: true },
      }),
      prisma.member.findMany({
        where: { deletedAt: null },
        select: { joinDate: true },
      }),
      prisma.attendance.findMany({
        where: { checkInTime: { gte: fourteenDaysAgoStart, lte: todayEnd }, status: 'ALLOWED' },
        select: { checkInTime: true, method: true },
      }),
    ]);

    const statusMap = new Map(statusCounts.map((s) => [s.status, s._count.id]));
    const activeMembers = statusMap.get('ACTIVE') || 0;
    const inactiveMembers = statusMap.get('INACTIVE') || 0;
    const expiredMembers = statusMap.get('EXPIRED') || 0;
    const frozenMembers = statusMap.get('FROZEN') || 0;
    const totalMembers = statusCounts.reduce((acc, s) => acc + s._count.id, 0);

    const monthlyRevenue = Number((monthlyPaymentsAgg._sum.amount || 0).toFixed(2));
    const pendingPayments = Number((pendingMembershipsAgg._sum.balanceDue || 0).toFixed(2));

    // Aggregate 6-month revenue & growth in memory (zero extra DB round trips)
    const revenueChart = [];
    const growthChart = [];
    for (let i = 5; i >= 0; i--) {
      const mRef = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ms = startOfMonth(mRef).getTime();
      const me = endOfMonth(mRef).getTime();
      const label = mRef.toLocaleString('en-IN', { month: 'short' });

      let rev = 0;
      for (const p of sixMonthPayments) {
        const t = p.paidAt.getTime();
        if (t >= ms && t <= me) rev += p.amount;
      }

      let newMembers = 0;
      let cumulativeMembers = 0;
      for (const m of allMembersJoinDates) {
        const t = m.joinDate.getTime();
        if (t <= me) cumulativeMembers++;
        if (t >= ms && t <= me) newMembers++;
      }

      revenueChart.push({ month: label, revenue: Math.round(rev) });
      growthChart.push({ month: label, newMembers, totalMembers: cumulativeMembers });
    }

    // Aggregate 14-day attendance in memory
    const attendanceChart = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(now, -i);
      const ds = startOfDay(d).getTime();
      const de = endOfDay(d).getTime();
      let checkIns = 0;
      let qr = 0;
      for (const a of fourteenDayAttendance) {
        const t = a.checkInTime.getTime();
        if (t >= ds && t <= de) {
          checkIns++;
          if (a.method === 'QR') qr++;
        }
      }
      attendanceChart.push({
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        checkIns,
        qr,
        manual: checkIns - qr,
      });
    }

    const plansMap = new Map(plans.map((p) => [p.id, p.name]));
    const planDistribution = planDistributionRaw.map((pd) => ({
      name: plansMap.get(pd.planId) || 'Other',
      value: pd._count.id,
    }));

    const payload = {
      kpis: {
        totalMembers,
        activeMembers,
        inactiveMembers,
        expiredMembers,
        frozenMembers,
        newRegistrations,
        todayAttendance,
        currentlyInside,
        monthlyRevenue,
        pendingPayments,
        monthlyRenewals,
      },
      revenueChart,
      growthChart,
      attendanceChart,
      planDistribution,
      recentTransactions,
      upcomingExpirations,
    };

    summaryCache = { data: payload, expiresAt: Date.now() + SUMMARY_TTL_MS };
    res.json(payload);
  })
);

const planSchema = z.object({
  name: z.string().min(2),
  durationDays: z.coerce.number().int().min(1),
  price: z.coerce.number().min(0),
  description: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

router.get(
  '/plans',
  authenticate,
  requirePermission('dashboard.read'),
  asyncHandler(async (_req, res) => {
    const plans = await prisma.membershipPlan.findMany({
      orderBy: [{ isActive: 'desc' }, { price: 'asc' }],
    });
    res.json(plans);
  })
);

router.post(
  '/plans',
  authenticate,
  requirePermission('members.write'),
  validate(planSchema),
  asyncHandler(async (req, res) => {
    const code = `PLAN-${req.body.name.toUpperCase().replace(/[^A-Z0-9]+/g, '-').slice(0, 12)}-${Date.now().toString().slice(-4)}`;
    const plan = await prisma.membershipPlan.create({
      data: {
        code,
        name: req.body.name.trim(),
        durationDays: req.body.durationDays,
        price: req.body.price,
        description: req.body.description || null,
        isActive: req.body.isActive ?? true,
      },
    });
    invalidateDashboardCache();
    res.status(201).json(plan);
  })
);

router.put(
  '/plans/:id',
  authenticate,
  requirePermission('members.write'),
  validate(planSchema.partial()),
  asyncHandler(async (req, res) => {
    const existing = await prisma.membershipPlan.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError('Subscription plan not found.', 404);
    const updated = await prisma.membershipPlan.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.name !== undefined ? { name: req.body.name.trim() } : {}),
        ...(req.body.durationDays !== undefined ? { durationDays: req.body.durationDays } : {}),
        ...(req.body.price !== undefined ? { price: req.body.price } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description || null } : {}),
        ...(req.body.isActive !== undefined ? { isActive: req.body.isActive } : {}),
      },
    });
    invalidateDashboardCache();
    res.json(updated);
  })
);

export default router;
