import crypto from 'crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { addDays, endOfDay, endOfMonth, startOfDay, startOfMonth } from '../utils/helpers';

const router = Router();

export async function getOrCreateDeskQrToken(): Promise<{ token: string; updatedAt: Date }> {
  const existing = await prisma.systemSetting.findUnique({ where: { key: 'DESK_QR_TOKEN' } });
  if (existing && existing.value) {
    return { token: existing.value, updatedAt: existing.updatedAt };
  }
  const token = `IPDESK-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
  const created = await prisma.systemSetting.upsert({
    where: { key: 'DESK_QR_TOKEN' },
    update: { value: token },
    create: {
      key: 'DESK_QR_TOKEN',
      value: token,
      group: 'attendance',
      description: 'Active Gym Desk QR token scanned by members for self check-in/out',
    },
  });
  return { token: created.value, updatedAt: created.updatedAt };
}

router.get(
  '/desk-qr',
  authenticate,
  requirePermission('attendance.read'),
  asyncHandler(async (_req, res) => {
    const desk = await getOrCreateDeskQrToken();
    res.json(desk);
  })
);

router.post(
  '/desk-qr/rotate',
  authenticate,
  requirePermission('attendance.write'),
  asyncHandler(async (_req, res) => {
    const token = `IPDESK-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;
    const updated = await prisma.systemSetting.upsert({
      where: { key: 'DESK_QR_TOKEN' },
      update: { value: token },
      create: {
        key: 'DESK_QR_TOKEN',
        value: token,
        group: 'attendance',
        description: 'Active Gym Desk QR token scanned by members for self check-in/out',
      },
    });
    res.json({ token: updated.value, updatedAt: updated.updatedAt, message: 'Gym Desk QR rotated successfully.' });
  })
);

const checkInSchema = z.object({
  identifier: z.string().min(1),
  method: z.enum(['QR', 'MANUAL', 'BIOMETRIC']).default('QR'),
  notes: z.string().optional(),
});

router.post(
  '/check-in',
  authenticate,
  requirePermission('attendance.write'),
  validate(checkInSchema),
  asyncHandler(async (req, res) => {
    const id = req.body.identifier.trim();
    const member = await prisma.member.findFirst({
      where: {
        deletedAt: null,
        OR: [{ id }, { memberCode: id }, { qrToken: id }, { phone: id }],
      },
      include: {
        memberships: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } },
      },
    });

    if (!member) throw new AppError('Member not found for the scanned QR / code.', 404);

    const now = new Date();
    const latestMs = member.memberships[0];
    const isFrozen = member.status === 'FROZEN' || latestMs?.status === 'FROZEN';
    const isExpired =
      member.status === 'EXPIRED' ||
      !latestMs ||
      latestMs.endDate < now ||
      latestMs.status === 'EXPIRED' ||
      latestMs.status === 'CANCELLED';

    const openEntry = await prisma.attendance.findFirst({
      where: {
        memberId: member.id,
        checkInTime: { gte: startOfDay(now), lte: endOfDay(now) },
        checkOutTime: null,
        status: 'ALLOWED',
      },
    });

    if (openEntry) {
      if (req.body.method === 'QR' || req.body.method === 'BIOMETRIC') {
        const mins = Math.max(1, Math.round((now.getTime() - openEntry.checkInTime.getTime()) / 60000));
        const updated = await prisma.attendance.update({
          where: { id: openEntry.id },
          data: { checkOutTime: now, durationMins: mins },
          include: { member: { select: { fullName: true, memberCode: true } } },
        });
        res.json({ action: 'CHECK_OUT', message: `${member.fullName} checked out (${mins} mins).`, attendance: updated });
        return;
      }
      throw new AppError(`${member.fullName} is already checked in today! Use Check-Out first.`, 409);
    }

    if (isFrozen) {
      await prisma.attendance.create({
        data: { memberId: member.id, method: req.body.method, status: 'DENIED_FROZEN', notes: 'Membership currently frozen' },
      });
      throw new AppError(`Entry denied: ${member.fullName}'s membership is currently FROZEN.`, 403);
    }

    if (isExpired) {
      await prisma.attendance.create({
        data: { memberId: member.id, method: req.body.method, status: 'DENIED_EXPIRED', notes: 'Membership expired' },
      });
      throw new AppError(`Entry denied: ${member.fullName}'s membership has EXPIRED. Please renew at the desk.`, 403);
    }

    const isLateHour = now.getHours() >= 21 || now.getHours() < 5;
    const attendance = await prisma.attendance.create({
      data: {
        memberId: member.id,
        checkInTime: now,
        method: req.body.method,
        isLateHour,
        status: 'ALLOWED',
        notes: req.body.notes || null,
      },
      include: {
        member: { select: { id: true, fullName: true, memberCode: true, phone: true } },
      },
    });

    res.status(201).json({
      action: 'CHECK_IN',
      message: `Welcome ${member.fullName}! Checked in via ${req.body.method}.`,
      attendance,
      planName: latestMs?.plan.name,
      expiryDate: latestMs?.endDate,
    });
  })
);

router.post(
  '/:id/check-out',
  authenticate,
  requirePermission('attendance.write'),
  asyncHandler(async (req, res) => {
    const record = await prisma.attendance.findUnique({
      where: { id: req.params.id },
      include: { member: { select: { fullName: true } } },
    });
    if (!record) throw new AppError('Attendance record not found.', 404);
    if (record.checkOutTime) throw new AppError('Already checked out.', 400);

    const now = new Date();
    const durationMins = Math.max(1, Math.round((now.getTime() - record.checkInTime.getTime()) / 60000));
    const updated = await prisma.attendance.update({
      where: { id: record.id },
      data: { checkOutTime: now, durationMins },
    });
    res.json({ message: `${record.member.fullName} checked out (${durationMins} min).`, attendance: updated });
  })
);

router.get(
  '/',
  authenticate,
  requirePermission('attendance.read'),
  asyncHandler(async (req, res) => {
    const scope = String(req.query.scope || 'today');
    const now = new Date();

    const where: Record<string, unknown> = {};
    if (scope === 'today') {
      where.checkInTime = { gte: startOfDay(now), lte: endOfDay(now) };
    } else if (scope === 'active') {
      where.checkInTime = { gte: startOfDay(now), lte: endOfDay(now) };
      where.checkOutTime = null;
      where.status = 'ALLOWED';
    } else if (scope === 'month') {
      where.checkInTime = { gte: startOfMonth(now), lte: endOfMonth(now) };
    } else if (scope === 'late') {
      where.isLateHour = true;
    }

    const items = await prisma.attendance.findMany({
      where,
      orderBy: { checkInTime: 'desc' },
      take: 250,
      include: {
        member: { select: { id: true, fullName: true, memberCode: true, phone: true, status: true } },
      },
    });

    const todayStart = startOfDay(now);
    const todayEnd = endOfDay(now);
    const [todayTotal, activeNow, deniedToday, lateCount] = await Promise.all([
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, status: 'ALLOWED' } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, checkOutTime: null, status: 'ALLOWED' } }),
      prisma.attendance.count({ where: { checkInTime: { gte: todayStart, lte: todayEnd }, status: { not: 'ALLOWED' } } }),
      prisma.attendance.count({ where: { checkInTime: { gte: startOfMonth(now), lte: endOfMonth(now) }, isLateHour: true } }),
    ]);

    const recent = await prisma.attendance.findMany({
      where: { checkInTime: { gte: addDays(now, -14) }, status: 'ALLOWED' },
      select: { checkInTime: true },
    });
    const hourBuckets = Array.from({ length: 17 }, (_, i) => ({ hour: `${String(i + 5).padStart(2, '0')}:00`, count: 0 }));
    for (const r of recent) {
      const h = r.checkInTime.getHours();
      if (h >= 5 && h <= 21) hourBuckets[h - 5].count++;
    }

    res.json({
      items,
      stats: { todayTotal, activeNow, deniedToday, lateCount },
      peakHours: hourBuckets,
    });
  })
);

router.post(
  '/biometric-webhook',
  authenticate,
  requirePermission('attendance.write'),
  asyncHandler(async (req, res) => {
    const { deviceCode, biometricId } = req.body;
    if (!biometricId) throw new AppError('biometricId is required.', 400);
    const member = await prisma.member.findFirst({
      where: { OR: [{ memberCode: biometricId }, { qrToken: biometricId }] },
    });
    if (!member) {
      res.status(404).json({ ok: false, error: 'Unmapped biometric ID' });
      return;
    }
    const att = await prisma.attendance.create({
      data: {
        memberId: member.id,
        method: 'BIOMETRIC',
        status: member.status === 'ACTIVE' ? 'ALLOWED' : 'DENIED_EXPIRED',
        notes: `Device: ${deviceCode || 'GATE-01'}`,
      },
    });
    res.json({ ok: true, status: att.status, member: member.fullName });
  })
);

export default router;
