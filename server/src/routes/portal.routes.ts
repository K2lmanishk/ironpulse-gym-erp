import { Router } from 'express';
import QRCode from 'qrcode';
import { prisma } from '../config/prisma';
import { authenticate } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';

const router = Router();

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    if (!req.user?.memberId) {
      throw new AppError('No member profile linked to this account.', 404);
    }
    const member = await prisma.member.findUnique({
      where: { id: req.user.memberId },
      include: {
        memberships: { orderBy: { endDate: 'desc' }, include: { plan: true } },
        attendance: { orderBy: { checkInTime: 'desc' }, take: 25 },
        payments: { orderBy: { paidAt: 'desc' }, take: 25, include: { invoice: true } },
        trainerAssignments: { where: { isActive: true }, include: { trainer: true } },
        dietPlans: { orderBy: { createdAt: 'desc' }, include: { details: { orderBy: { sortOrder: 'asc' } }, trainer: { select: { fullName: true } } } },
        measurements: { orderBy: { recordedAt: 'asc' } },
        waterLogs: { orderBy: { loggedAt: 'desc' }, take: 10 },
        classBookings: { where: { status: { in: ['CONFIRMED', 'WAITLISTED'] } }, include: { gymClass: true }, orderBy: { classDate: 'asc' } },
        referrals: { select: { fullName: true, joinDate: true, status: true } },
      },
    });
    if (!member) throw new AppError('Member record not found.', 404);
    const qrDataUrl = await QRCode.toDataURL(member.qrToken, { margin: 1, width: 260 });
    const [announcements, classes] = await Promise.all([
      prisma.notification.findMany({ where: { type: 'ANNOUNCEMENT' }, orderBy: { createdAt: 'desc' }, take: 5 }),
      prisma.gymClass.findMany({
        where: { isActive: true },
        include: { trainer: { select: { fullName: true } }, _count: { select: { bookings: { where: { status: 'CONFIRMED' } } } } },
      }),
    ]);
    res.json({ member, qrDataUrl, announcements, availableClasses: classes });
  })
);

export default router;
