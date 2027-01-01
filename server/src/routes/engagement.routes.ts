import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import { addDays } from '../utils/helpers';

const router = Router();

router.get(
  '/overview',
  authenticate,
  requirePermission('notifications.read'),
  asyncHandler(async (_req, res) => {
    const [notifications, templates, feedback, topReferrers] = await Promise.all([
      prisma.notification.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: { member: { select: { fullName: true, memberCode: true, phone: true } } },
      }),
      prisma.notificationTemplate.findMany({ orderBy: { code: 'asc' } }),
      prisma.feedback.findMany({
        orderBy: { createdAt: 'desc' },
        include: { member: { select: { fullName: true, memberCode: true } } },
      }),
      prisma.member.findMany({
        where: { deletedAt: null, rewardPoints: { gt: 0 } },
        orderBy: { rewardPoints: 'desc' },
        take: 10,
        select: { id: true, fullName: true, memberCode: true, referralCode: true, rewardPoints: true, _count: { select: { referrals: true } } },
      }),
    ]);
    res.json({ notifications, templates, feedback, topReferrers });
  })
);

router.post(
  '/notifications',
  authenticate,
  requirePermission('notifications.write'),
  validate(
    z.object({
      title: z.string().min(2),
      message: z.string().min(3),
      type: z.enum(['EXPIRY', 'PAYMENT_DUE', 'RENEWAL', 'BIRTHDAY', 'ATTENDANCE', 'LOW_STOCK', 'MAINTENANCE', 'ANNOUNCEMENT', 'GENERAL']).default('ANNOUNCEMENT'),
      channel: z.enum(['IN_APP', 'WHATSAPP', 'SMS', 'EMAIL']).default('IN_APP'),
      priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
      memberId: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const n = await prisma.notification.create({
      data: { ...req.body, memberId: req.body.memberId || null, status: req.body.channel === 'IN_APP' ? 'UNREAD' : 'SENT', sentAt: new Date() },
    });
    res.status(201).json(n);
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  requirePermission('notifications.read'),
  asyncHandler(async (req, res) => {
    const n = await prisma.notification.update({ where: { id: req.params.id }, data: { status: 'READ', readAt: new Date() } });
    res.json(n);
  })
);

// Auto-scan and dispatch reminders for expiring memberships, dues, birthdays, low stock
router.post(
  '/run-reminders',
  authenticate,
  requirePermission('notifications.write'),
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const soon = addDays(now, 7);
    let created = 0;

    const expiring = await prisma.membership.findMany({
      where: { status: 'ACTIVE', endDate: { gte: now, lte: soon } },
      include: { member: true, plan: true },
    });
    for (const ms of expiring) {
      await prisma.notification.create({
        data: {
          title: 'Renewal Reminder',
          message: `${ms.member.fullName}'s ${ms.plan.name} expires on ${ms.endDate.toISOString().slice(0, 10)}.`,
          type: 'RENEWAL',
          channel: 'WHATSAPP',
          priority: 'HIGH',
          memberId: ms.memberId,
          status: 'SENT',
          sentAt: now,
        },
      });
      created++;
    }

    const dues = await prisma.membership.findMany({ where: { balanceDue: { gt: 0 } }, include: { member: true } });
    for (const d of dues) {
      await prisma.notification.create({
        data: {
          title: 'Payment Due Reminder',
          message: `₹${d.balanceDue.toLocaleString('en-IN')} pending for ${d.member.fullName} (${d.member.memberCode}).`,
          type: 'PAYMENT_DUE',
          channel: 'SMS',
          priority: 'HIGH',
          memberId: d.memberId,
          status: 'SENT',
          sentAt: now,
        },
      });
      created++;
    }

    res.json({ generated: created, expiringFound: expiring.length, duesFound: dues.length });
  })
);

router.put(
  '/templates/:id',
  authenticate,
  requirePermission('notifications.write'),
  validate(z.object({ subject: z.string().optional(), body: z.string().min(5), channel: z.enum(['IN_APP', 'WHATSAPP', 'SMS', 'EMAIL']).optional(), isActive: z.boolean().optional() })),
  asyncHandler(async (req, res) => {
    const tpl = await prisma.notificationTemplate.update({ where: { id: req.params.id }, data: req.body });
    res.json(tpl);
  })
);

router.post(
  '/feedback',
  authenticate,
  validate(z.object({ memberId: z.string().optional(), memberName: z.string().optional(), type: z.enum(['FEEDBACK', 'COMPLAINT', 'SUGGESTION']).default('FEEDBACK'), category: z.string().default('FACILITY'), rating: z.coerce.number().int().min(1).max(5).optional(), subject: z.string().min(2), message: z.string().min(4) })),
  asyncHandler(async (req, res) => {
    const isMember = req.user?.role === 'MEMBER';
    const memberId = isMember ? req.user?.memberId || null : req.body.memberId || req.user?.memberId || null;
    const memberName = isMember ? req.user?.fullName || 'Member' : req.body.memberName || req.user?.fullName || 'Anonymous';
    const fb = await prisma.feedback.create({
      data: {
        type: req.body.type,
        category: req.body.category,
        rating: req.body.rating,
        subject: req.body.subject,
        message: req.body.message,
        memberId,
        memberName,
      },
    });
    res.status(201).json(fb);
  })
);

router.patch(
  '/feedback/:id',
  authenticate,
  requirePermission('notifications.write'),
  validate(z.object({ status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'CLOSED']), resolution: z.string().optional() })),
  asyncHandler(async (req, res) => {
    const fb = await prisma.feedback.update({
      where: { id: req.params.id },
      data: { status: req.body.status, resolution: req.body.resolution, resolvedAt: req.body.status === 'RESOLVED' ? new Date() : null },
    });
    res.json(fb);
  })
);

export default router;
