import { Router } from 'express';
import QRCode from 'qrcode';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { endOfDay, endOfMonth, startOfDay, startOfMonth } from '../utils/helpers';
import { getOrCreateDeskQrToken } from './attendance.routes';

const router = Router();

function extractDeskToken(raw: string): string {
  const trimmed = raw.trim();
  try {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
      const u = new URL(trimmed);
      const q = u.searchParams.get('desk');
      if (q) return q.trim();
    }
  } catch {
    // not a URL, treat as raw token
  }
  const match = trimmed.match(/[?&]desk=([^&\s]+)/);
  if (match?.[1]) return decodeURIComponent(match[1]).trim();
  return trimmed;
}

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user?.memberId) {
      throw new AppError('No member profile linked to this account.', 404);
    }
    const now = new Date();
    const member = await prisma.member.findUnique({
      where: { id: req.user.memberId },
      include: {
        memberships: { orderBy: { endDate: 'desc' }, include: { plan: true } },
        attendance: { orderBy: { checkInTime: 'desc' }, take: 25 },
        payments: { orderBy: { paidAt: 'desc' }, take: 25, include: { invoice: true } },
        trainerAssignments: { where: { isActive: true }, include: { trainer: true } },
        dietPlans: { orderBy: { createdAt: 'desc' }, include: { details: { orderBy: { sortOrder: 'asc' } }, trainer: { select: { fullName: true } } } },
        measurements: { orderBy: { recordedAt: 'asc' } },
        referrals: { select: { fullName: true, joinDate: true, status: true } },
      },
    });
    if (!member) throw new AppError('Member record not found.', 404);

    const [qrDataUrl, announcements, activeCheckIn, totalVisits, thisMonthVisits, durationAgg] = await Promise.all([
      QRCode.toDataURL(member.qrToken, { margin: 1, width: 260 }),
      prisma.notification.findMany({ where: { type: 'ANNOUNCEMENT' }, orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.attendance.findFirst({
        where: {
          memberId: member.id,
          checkInTime: { gte: startOfDay(now), lte: endOfDay(now) },
          checkOutTime: null,
          status: 'ALLOWED',
        },
        orderBy: { checkInTime: 'desc' },
      }),
      prisma.attendance.count({
        where: { memberId: member.id, status: 'ALLOWED' },
      }),
      prisma.attendance.count({
        where: {
          memberId: member.id,
          status: 'ALLOWED',
          checkInTime: { gte: startOfMonth(now), lte: endOfMonth(now) },
        },
      }),
      prisma.attendance.aggregate({
        _sum: { durationMins: true },
        where: { memberId: member.id, status: 'ALLOWED' },
      }),
    ]);

    const attendanceStats = {
      totalVisits,
      thisMonthVisits,
      totalMinutes: durationAgg._sum.durationMins || 0,
      lastVisitAt: member.attendance[0]?.checkInTime ?? null,
    };

    res.json({ member, qrDataUrl, announcements, activeCheckIn, attendanceStats });
  })
);

router.post(
  '/desk-scan',
  authenticate,
  validate(z.object({ deskToken: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    if (!req.user?.memberId) {
      throw new AppError('Only accounts linked to a member profile can use Desk QR Check-In.', 403);
    }

    const scannedToken = extractDeskToken(req.body.deskToken);
    const { token: activeToken } = await getOrCreateDeskQrToken();
    if (scannedToken !== activeToken) {
      throw new AppError('Invalid or expired Gym Desk QR code. Please scan the latest QR at the front desk.', 400);
    }

    const member = await prisma.member.findUnique({
      where: { id: req.user.memberId },
      include: {
        memberships: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } },
      },
    });
    if (!member || member.deletedAt) {
      throw new AppError('Member record not found.', 404);
    }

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
      const mins = Math.max(1, Math.round((now.getTime() - openEntry.checkInTime.getTime()) / 60000));
      const updated = await prisma.attendance.update({
        where: { id: openEntry.id },
        data: { checkOutTime: now, durationMins: mins },
      });
      res.json({
        action: 'CHECK_OUT',
        message: `Checked out successfully! Workout duration: ${mins} min${mins === 1 ? '' : 's'}.`,
        attendance: updated,
      });
      return;
    }

    if (isFrozen) {
      await prisma.attendance.create({
        data: { memberId: member.id, method: 'QR', status: 'DENIED_FROZEN', notes: 'Self desk scan blocked: frozen membership' },
      });
      throw new AppError('Entry denied: Your membership is currently FROZEN. Please contact the front desk.', 403);
    }

    if (isExpired) {
      await prisma.attendance.create({
        data: { memberId: member.id, method: 'QR', status: 'DENIED_EXPIRED', notes: 'Self desk scan blocked: expired membership' },
      });
      throw new AppError('Entry denied: Your membership has EXPIRED. Please renew at the front desk.', 403);
    }

    const isLateHour = now.getHours() >= 21 || now.getHours() < 5;
    const attendance = await prisma.attendance.create({
      data: {
        memberId: member.id,
        checkInTime: now,
        method: 'QR',
        isLateHour,
        status: 'ALLOWED',
        notes: 'Self check-in via Gym Desk QR',
      },
    });

    res.status(201).json({
      action: 'CHECK_IN',
      message: `Checked in successfully! Welcome to the gym, ${member.fullName}.`,
      attendance,
      planName: latestMs?.plan.name,
      expiryDate: latestMs?.endDate,
    });
  })
);

export default router;
