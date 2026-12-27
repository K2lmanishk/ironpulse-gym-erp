import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { addDays, endOfDay, endOfMonth, startOfDay, startOfMonth } from '../utils/helpers';

const router = Router();

router.get(
  '/summary',
  authenticate,
  requirePermission('dashboard.read'),
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);
    const next14 = addDays(now, 14);

    const [
      totalMembers,
      activeMembers,
      inactiveMembers,
      expiredMembers,
      frozenMembers,
      newRegistrations,
      todayAttendance,
      currentlyInside,
      monthlyPaymentsAgg,
      monthlySalesAgg,
      pendingMembershipsAgg,
      monthlyExpensesAgg,
      monthlyRenewals,
      recentTransactions,
      upcomingExpirations,
      trainers,
      lowStockProducts,
      dueMaintenanceCount,
      pendingLeavesCount,
      openFeedbackCount,
    ] = await Promise.all([
      prisma.member.count({ where: { deletedAt: null } }),
      prisma.member.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
      prisma.member.count({ where: { deletedAt: null, status: 'INACTIVE' } }),
      prisma.member.count({ where: { deletedAt: null, status: 'EXPIRED' } }),
      prisma.member.count({ where: { deletedAt: null, status: 'FROZEN' } }),
      prisma.member.count({ where: { deletedAt: null, createdAt: { gte: monthStart, lte: monthEnd } } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, status: 'ALLOWED' } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, checkOutTime: null, status: 'ALLOWED' } }),
      prisma.payment.aggregate({
        _sum: { amount: true },
        where: { paidAt: { gte: monthStart, lte: monthEnd }, status: { in: ['COMPLETED', 'PARTIAL'] } },
      }),
      prisma.sale.aggregate({
        _sum: { totalAmount: true },
        where: { saleDate: { gte: monthStart, lte: monthEnd } },
      }),
      prisma.membership.aggregate({
        _sum: { balanceDue: true },
        where: { balanceDue: { gt: 0 }, status: { in: ['ACTIVE', 'FROZEN'] } },
      }),
      prisma.expense.aggregate({
        _sum: { amount: true },
        where: { expenseDate: { gte: monthStart, lte: monthEnd } },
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
      prisma.trainer.findMany({
        where: { deletedAt: null, isActive: true },
        include: {
          assignments: { where: { isActive: true } },
          ptSessions: { where: { scheduledAt: { gte: monthStart, lte: monthEnd } } },
        },
      }),
      prisma.product.findMany({
        where: { deletedAt: null, isActive: true },
        select: { id: true, name: true, stockQty: true, lowStockLevel: true },
      }),
      prisma.equipment.count({
        where: { deletedAt: null, condition: { in: ['NEEDS_SERVICE', 'UNDER_REPAIR'] } },
      }),
      prisma.leaveRequest.count({ where: { status: 'PENDING' } }),
      prisma.feedback.count({ where: { status: { in: ['OPEN', 'IN_REVIEW'] } } }),
    ]);

    const monthlyRevenue = Number(((monthlyPaymentsAgg._sum.amount || 0) + (monthlySalesAgg._sum.totalAmount || 0)).toFixed(2));
    const monthlyExpenses = Number((monthlyExpensesAgg._sum.amount || 0).toFixed(2));
    const netProfit = Number((monthlyRevenue - monthlyExpenses).toFixed(2));
    const pendingPayments = Number((pendingMembershipsAgg._sum.balanceDue || 0).toFixed(2));
    const lowStockCount = lowStockProducts.filter((p) => p.stockQty <= p.lowStockLevel).length;

    const revenueChart = [];
    const growthChart = [];
    for (let i = 5; i >= 0; i--) {
      const mRef = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const ms = startOfMonth(mRef);
      const me = endOfMonth(mRef);
      const label = mRef.toLocaleString('en-IN', { month: 'short' });

      const [paySum, saleSum, expSum, newCount, cumulativeCount] = await Promise.all([
        prisma.payment.aggregate({ _sum: { amount: true }, where: { paidAt: { gte: ms, lte: me }, status: { in: ['COMPLETED', 'PARTIAL'] } } }),
        prisma.sale.aggregate({ _sum: { totalAmount: true }, where: { saleDate: { gte: ms, lte: me } } }),
        prisma.expense.aggregate({ _sum: { amount: true }, where: { expenseDate: { gte: ms, lte: me } } }),
        prisma.member.count({ where: { deletedAt: null, joinDate: { gte: ms, lte: me } } }),
        prisma.member.count({ where: { deletedAt: null, joinDate: { lte: me } } }),
      ]);

      const rev = Math.round((paySum._sum.amount || 0) + (saleSum._sum.totalAmount || 0));
      const exp = Math.round(expSum._sum.amount || 0);
      revenueChart.push({ month: label, revenue: rev, expenses: exp, profit: rev - exp });
      growthChart.push({ month: label, newMembers: newCount, totalMembers: cumulativeCount });
    }

    const attendanceChart = [];
    for (let i = 13; i >= 0; i--) {
      const d = addDays(now, -i);
      const ds = startOfDay(d);
      const de = endOfDay(d);
      const [total, qrCount] = await Promise.all([
        prisma.attendance.count({ where: { checkInTime: { gte: ds, lte: de }, status: 'ALLOWED' } }),
        prisma.attendance.count({ where: { checkInTime: { gte: ds, lte: de }, status: 'ALLOWED', method: 'QR' } }),
      ]);
      attendanceChart.push({
        date: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        checkIns: total,
        qr: qrCount,
        manual: total - qrCount,
      });
    }

    const planDistributionRaw = await prisma.membership.groupBy({
      by: ['planId'],
      where: { status: 'ACTIVE' },
      _count: { id: true },
    });
    const plansMap = new Map((await prisma.membershipPlan.findMany()).map((p) => [p.id, p.name]));
    const planDistribution = planDistributionRaw.map((pd) => ({
      name: plansMap.get(pd.planId) || 'Other',
      value: pd._count.id,
    }));

    const trainerPerformance = trainers.map((t) => ({
      id: t.id,
      name: t.fullName,
      specialization: t.specialization,
      assignedMembers: t.assignments.length,
      sessionsThisMonth: t.ptSessions.length,
      completedSessions: t.ptSessions.filter((s) => s.status === 'COMPLETED').length,
      revenueGenerated: t.ptSessions.filter((s) => s.status === 'COMPLETED').reduce((sum, s) => sum + s.fee, 0),
      rating: t.rating,
    })).sort((a, b) => b.assignedMembers - a.assignedMembers);

    res.json({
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
        monthlyExpenses,
        netProfit,
        monthlyRenewals,
        lowStockCount,
        dueMaintenanceCount,
        pendingLeavesCount,
        openFeedbackCount,
      },
      revenueChart,
      growthChart,
      attendanceChart,
      planDistribution,
      trainerPerformance,
      recentTransactions,
      upcomingExpirations,
    });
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
    res.json(updated);
  })
);

export default router;
