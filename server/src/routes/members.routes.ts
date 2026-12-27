import { Router } from 'express';
import { z } from 'zod';
import QRCode from 'qrcode';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { logAudit } from '../middleware/audit';
import { env } from '../config/env';
import {
  addDays,
  calculateBmi,
  calculateGstSplit,
  generateCode,
  generateQrToken,
  generateReferralCode,
  parsePagination,
  toCsv,
} from '../utils/helpers';

const router = Router();

const uploadDir = path.resolve(env.UPLOAD_DIR);
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_UPLOAD_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);
const ALLOWED_UPLOAD_MIME = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeExt = path.extname(file.originalname).toLowerCase().replace(/[^a-z0-9.]/g, '');
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${safeExt}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_UPLOAD_EXT.has(ext) || !ALLOWED_UPLOAD_MIME.has(file.mimetype)) {
      cb(new AppError('Only JPG, PNG, WEBP images or PDF documents are allowed.', 400));
      return;
    }
    cb(null, true);
  },
});

const memberCreateSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().min(6),
  alternatePhone: z.string().optional(),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  dateOfBirth: z.string().optional().nullable(),
  bloodGroup: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyRelation: z.string().optional(),
  medicalConditions: z.string().optional(),
  allergies: z.string().optional(),
  fitnessGoal: z.string().optional(),
  fitnessLevel: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('BEGINNER'),
  status: z.enum(['ACTIVE', 'INACTIVE', 'EXPIRED', 'FROZEN', 'SUSPENDED']).default('ACTIVE'),
  notes: z.string().optional(),
  planId: z.string().optional(),
  trainerId: z.string().optional(),
  paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'ONLINE']).optional(),
  amountPaid: z.coerce.number().min(0).optional(),
  couponCode: z.string().optional(),
  referredByCode: z.string().optional(),
});

router.get(
  '/',
  authenticate,
  requirePermission('members.read'),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || '').trim();
    const gender = String(req.query.gender || '').trim();
    const sortBy = String(req.query.sortBy || 'createdAt');
    const sortDir = req.query.sortDir === 'asc' ? 'asc' : 'desc';

    const where: Record<string, unknown> = { deletedAt: null };
    if (status && status !== 'ALL') where.status = status;
    if (gender && gender !== 'ALL') where.gender = gender;
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { memberCode: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const allowedSort = new Set(['createdAt', 'fullName', 'memberCode', 'joinDate', 'status']);
    const orderBy = { [allowedSort.has(sortBy) ? sortBy : 'createdAt']: sortDir };

    const [total, items] = await Promise.all([
      prisma.member.count({ where }),
      prisma.member.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          memberships: {
            orderBy: { endDate: 'desc' },
            take: 1,
            include: { plan: { select: { name: true, planType: true } } },
          },
          trainerAssignments: {
            where: { isActive: true },
            take: 1,
            include: { trainer: { select: { id: true, fullName: true } } },
          },
        },
      }),
    ]);

    res.json({ items, total, page, limit, totalPages: Math.ceil(total / limit) });
  })
);

router.get(
  '/export',
  authenticate,
  requirePermission('members.read'),
  asyncHandler(async (req, res) => {
    const members = await prisma.member.findMany({
      where: { deletedAt: null },
      include: {
        memberships: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: { select: { name: true } } } },
        trainerAssignments: { where: { isActive: true }, take: 1, include: { trainer: { select: { fullName: true } } } },
      },
      orderBy: { memberCode: 'asc' },
    });

    const rows = members.map((m) => ({
      MemberCode: m.memberCode,
      FullName: m.fullName,
      Phone: m.phone,
      Email: m.email || '',
      Gender: m.gender,
      Status: m.status,
      Plan: m.memberships[0]?.plan.name || 'None',
      PlanExpiry: m.memberships[0]?.endDate.toISOString().slice(0, 10) || '',
      BalanceDue: m.memberships[0]?.balanceDue ?? 0,
      Trainer: m.trainerAssignments[0]?.trainer.fullName || 'Unassigned',
      JoinDate: m.joinDate.toISOString().slice(0, 10),
    }));

    const csv = toCsv(rows);
    await logAudit(req, 'EXPORT', 'Member', null, `Exported ${rows.length} members to CSV`);
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="ironpulse-members.csv"');
    res.send(csv);
  })
);

router.get(
  '/:id',
  authenticate,
  requirePermission('members.read'),
  asyncHandler(async (req, res) => {
    const member = await prisma.member.findUnique({
      where: { id: req.params.id },
      include: {
        documents: { orderBy: { uploadedAt: 'desc' } },
        memberships: { orderBy: { startDate: 'desc' }, include: { plan: true } },
        membershipHistory: { orderBy: { createdAt: 'desc' }, take: 30 },
        attendance: { orderBy: { checkInTime: 'desc' }, take: 30 },
        payments: { orderBy: { paidAt: 'desc' }, take: 30, include: { invoice: { select: { id: true, invoiceNumber: true } } } },
        invoices: { orderBy: { issueDate: 'desc' }, take: 30 },
        trainerAssignments: { orderBy: { startDate: 'desc' }, include: { trainer: true } },
        dietPlans: { orderBy: { createdAt: 'desc' }, include: { trainer: { select: { fullName: true } }, details: { orderBy: { sortOrder: 'asc' } } } },
        measurements: { orderBy: { recordedAt: 'asc' } },
        progressPhotos: { orderBy: { takenAt: 'desc' } },
        waterLogs: { orderBy: { loggedAt: 'desc' }, take: 14 },
        referrals: { select: { id: true, memberCode: true, fullName: true, joinDate: true, status: true } },
      },
    });
    if (!member || member.deletedAt) throw new AppError('Member not found.', 404);
    const qrDataUrl = await QRCode.toDataURL(member.qrToken, { margin: 1, width: 280 });
    res.json({ ...member, qrDataUrl });
  })
);

router.post(
  '/',
  authenticate,
  requirePermission('members.write'),
  validate(memberCreateSchema),
  asyncHandler(async (req, res) => {
    const data = req.body;
    const totalCount = await prisma.member.count();
    const memberCode = generateCode('IP', totalCount + 1);
    const qrToken = generateQrToken();

    let referrer = null;
    if (data.referredByCode) {
      referrer = await prisma.member.findUnique({ where: { referralCode: data.referredByCode.toUpperCase() } });
    }

    const member = await prisma.$transaction(async (tx) => {
      const m = await tx.member.create({
        data: {
          memberCode,
          qrToken,
          fullName: data.fullName,
          email: data.email || null,
          phone: data.phone,
          alternatePhone: data.alternatePhone || null,
          gender: data.gender,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          bloodGroup: data.bloodGroup || null,
          address: data.address || null,
          city: data.city || null,
          emergencyContactName: data.emergencyContactName || null,
          emergencyContactPhone: data.emergencyContactPhone || null,
          emergencyRelation: data.emergencyRelation || null,
          medicalConditions: data.medicalConditions || null,
          allergies: data.allergies || null,
          fitnessGoal: data.fitnessGoal || 'GENERAL_FITNESS',
          fitnessLevel: data.fitnessLevel,
          status: data.status,
          notes: data.notes || null,
          referralCode: generateReferralCode(data.fullName),
          referredById: referrer?.id ?? null,
          rewardPoints: referrer ? 150 : 0,
        },
      });

      if (referrer) {
        await tx.member.update({ where: { id: referrer.id }, data: { rewardPoints: { increment: 250 } } });
      }

      if (data.trainerId) {
        await tx.trainerAssignment.create({
          data: { trainerId: data.trainerId, memberId: m.id, isActive: true },
        });
      }

      if (data.planId) {
        const plan = await tx.membershipPlan.findUnique({ where: { id: data.planId } });
        if (plan) {
          let discountAmount = 0;
          let appliedCoupon: string | null = null;
          if (data.couponCode) {
            const c = await tx.coupon.findUnique({ where: { code: data.couponCode.toUpperCase() } });
            if (c && c.isActive && c.usedCount < c.usageLimit && (!c.validUntil || c.validUntil >= new Date())) {
              const raw = c.discountType === 'PERCENT' ? (plan.price * c.discountValue) / 100 : c.discountValue;
              discountAmount = Math.min(raw, c.maxDiscount ?? raw, plan.price);
              appliedCoupon = c.code;
              await tx.coupon.update({ where: { id: c.id }, data: { usedCount: { increment: 1 } } });
            }
          }
          const base = plan.price + plan.admissionFee;
          const gst = calculateGstSplit(Math.max(0, base - discountAmount), plan.gstPercent);
          const paid = data.amountPaid !== undefined ? Math.min(data.amountPaid, gst.grandTotal) : gst.grandTotal;
          const balanceDue = Number((gst.grandTotal - paid).toFixed(2));
          const startDate = new Date();
          const endDate = addDays(startDate, plan.durationDays);

          const ms = await tx.membership.create({
            data: {
              memberId: m.id,
              planId: plan.id,
              startDate,
              endDate,
              originalEndDate: endDate,
              status: 'ACTIVE',
              basePrice: base,
              discountAmount,
              couponCode: appliedCoupon,
              taxAmount: gst.totalTax,
              totalAmount: gst.grandTotal,
              amountPaid: paid,
              balanceDue,
            },
          });

          await tx.membershipHistory.create({
            data: {
              memberId: m.id,
              membershipId: ms.id,
              action: 'ACTIVATED',
              details: `Enrolled on ${plan.name} (Total ₹${gst.grandTotal}, Paid ₹${paid})`,
              newEndDate: endDate,
              performedBy: req.user?.fullName || 'Staff',
            },
          });

          if (paid > 0) {
            const pCount = await tx.payment.count();
            const payment = await tx.payment.create({
              data: {
                receiptNumber: generateCode('RCP', pCount + 100),
                memberId: m.id,
                membershipId: ms.id,
                amount: paid,
                taxAmount: gst.totalTax,
                discountAmount,
                paymentMethod: data.paymentMethod || 'UPI',
                paymentType: balanceDue > 0 ? 'INSTALLMENT' : 'MEMBERSHIP',
                status: balanceDue > 0 ? 'PARTIAL' : 'COMPLETED',
                collectedBy: req.user?.fullName || 'Staff',
              },
            });

            const invCount = await tx.invoice.count();
            await tx.invoice.create({
              data: {
                invoiceNumber: generateCode('INV', invCount + 100),
                memberId: m.id,
                membershipId: ms.id,
                paymentId: payment.id,
                subtotal: base,
                discountAmount,
                cgstAmount: gst.cgstAmount,
                sgstAmount: gst.sgstAmount,
                totalTax: gst.totalTax,
                grandTotal: gst.grandTotal,
                amountPaid: paid,
                balanceDue,
                status: balanceDue > 0 ? 'PARTIAL' : 'PAID',
                lineItems: JSON.stringify([{ description: `${plan.name} (${plan.durationDays} days)`, qty: 1, unitPrice: base, total: base }]),
              },
            });
          }
        }
      }

      return m;
    });

    await logAudit(req, 'CREATE', 'Member', member.id, `Added member ${member.fullName} (${member.memberCode})`);
    res.status(201).json(member);
  })
);

router.put(
  '/:id',
  authenticate,
  requirePermission('members.write'),
  validate(memberCreateSchema.partial()),
  asyncHandler(async (req, res) => {
    const { planId, trainerId, paymentMethod, amountPaid, couponCode, referredByCode, dateOfBirth, email, ...fields } = req.body;
    const member = await prisma.member.update({
      where: { id: req.params.id },
      data: {
        ...fields,
        ...(email !== undefined ? { email: email || null } : {}),
        ...(dateOfBirth !== undefined ? { dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null } : {}),
      },
    });
    if (trainerId) {
      await prisma.trainerAssignment.updateMany({ where: { memberId: member.id, isActive: true }, data: { isActive: false, endDate: new Date() } });
      await prisma.trainerAssignment.create({ data: { trainerId, memberId: member.id, isActive: true } });
    }
    await logAudit(req, 'UPDATE', 'Member', member.id, `Updated member ${member.fullName} (${member.memberCode})`);
    res.json(member);
  })
);

router.delete(
  '/:id',
  authenticate,
  requirePermission('members.delete'),
  asyncHandler(async (req, res) => {
    const member = await prisma.member.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), status: 'INACTIVE' },
    });
    await logAudit(req, 'DELETE', 'Member', member.id, `Soft-deleted member ${member.fullName} (${member.memberCode})`);
    res.json({ message: 'Member archived successfully.' });
  })
);

router.post(
  '/:id/plan',
  authenticate,
  requirePermission('members.write'),
  validate(
    z.object({
      planId: z.string().min(1),
      mode: z.enum(['ASSIGN', 'RENEW', 'CHANGE']).default('CHANGE'),
      startDate: z.string().optional(),
      amountPaid: z.coerce.number().min(0).optional(),
      paymentMethod: z.enum(['CASH', 'UPI', 'CARD', 'BANK_TRANSFER', 'ONLINE']).default('UPI'),
      notes: z.string().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const member = await prisma.member.findUnique({
      where: { id: req.params.id },
      include: { memberships: { orderBy: { endDate: 'desc' }, take: 1, include: { plan: true } } },
    });
    if (!member || member.deletedAt) throw new AppError('Member not found.', 404);

    const plan = await prisma.membershipPlan.findUnique({ where: { id: req.body.planId } });
    if (!plan || !plan.isActive) throw new AppError('Selected membership plan is unavailable.', 404);

    const now = new Date();
    const prevMs = member.memberships[0];
    let startDate = req.body.startDate ? new Date(req.body.startDate) : now;
    if (req.body.mode === 'RENEW' && prevMs && prevMs.status === 'ACTIVE' && prevMs.endDate > now && !req.body.startDate) {
      startDate = new Date(prevMs.endDate);
    }
    const endDate = addDays(startDate, plan.durationDays);
    const totalAmount = Number(plan.price.toFixed(2));
    const paid = req.body.amountPaid !== undefined ? Math.min(req.body.amountPaid, totalAmount) : totalAmount;
    const balanceDue = Number((totalAmount - paid).toFixed(2));

    const result = await prisma.$transaction(async (tx) => {
      if (prevMs && prevMs.status === 'ACTIVE' && req.body.mode !== 'RENEW') {
        await tx.membership.update({
          where: { id: prevMs.id },
          data: { status: 'UPGRADED' },
        });
      }

      const ms = await tx.membership.create({
        data: {
          memberId: member.id,
          planId: plan.id,
          startDate,
          endDate,
          originalEndDate: endDate,
          status: 'ACTIVE',
          basePrice: totalAmount,
          discountAmount: 0,
          taxAmount: 0,
          totalAmount,
          amountPaid: paid,
          balanceDue,
          notes: req.body.notes || null,
        },
        include: { plan: true },
      });

      await tx.member.update({
        where: { id: member.id },
        data: { status: 'ACTIVE' },
      });

      await tx.membershipHistory.create({
        data: {
          memberId: member.id,
          membershipId: ms.id,
          action: req.body.mode === 'RENEW' ? 'RENEWED' : prevMs ? 'UPGRADED' : 'ACTIVATED',
          details: `${req.body.mode === 'RENEW' ? 'Renewed' : prevMs ? 'Changed plan to' : 'Assigned'} ${plan.name} (${plan.durationDays} days, ₹${totalAmount}, Paid ₹${paid})`,
          newEndDate: endDate,
          performedBy: req.user?.fullName || 'Staff',
        },
      });

      if (paid > 0) {
        const pCount = await tx.payment.count();
        await tx.payment.create({
          data: {
            receiptNumber: generateCode('RCP', pCount + 100),
            memberId: member.id,
            membershipId: ms.id,
            amount: paid,
            taxAmount: 0,
            discountAmount: 0,
            paymentMethod: req.body.paymentMethod,
            paymentType: balanceDue > 0 ? 'INSTALLMENT' : 'MEMBERSHIP',
            status: balanceDue > 0 ? 'PARTIAL' : 'COMPLETED',
            collectedBy: req.user?.fullName || 'Staff',
            notes: req.body.notes || `${req.body.mode} - ${plan.name}`,
          },
        });
      }

      return ms;
    });

    await logAudit(req, 'UPDATE', 'Membership', result.id, `${req.body.mode} plan for ${member.fullName} (${member.memberCode}) to ${plan.name}`);
    res.status(201).json({ message: `Plan updated to ${plan.name} (valid till ${endDate.toISOString().slice(0, 10)}).`, membership: result });
  })
);

router.post(
  '/:id/photo',
  authenticate,
  requirePermission('members.write'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw new AppError('No image file uploaded.', 400);
    const photoUrl = `/uploads/${req.file.filename}`;
    const member = await prisma.member.update({ where: { id: req.params.id }, data: { photoUrl } });
    res.json({ photoUrl, member });
  })
);

router.post(
  '/:id/documents',
  authenticate,
  requirePermission('members.write'),
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const title = String(req.body.title || req.file?.originalname || 'Document');
    const docType = String(req.body.docType || 'ID_PROOF');
    const fileUrl = req.file ? `/uploads/${req.file.filename}` : String(req.body.fileUrl || '#');
    const fileName = req.file?.originalname || title;
    const doc = await prisma.memberDocument.create({
      data: { memberId: req.params.id, title, docType, fileUrl, fileName },
    });
    res.status(201).json(doc);
  })
);

router.delete(
  '/:id/documents/:docId',
  authenticate,
  requirePermission('members.write'),
  asyncHandler(async (req, res) => {
    await prisma.memberDocument.delete({ where: { id: req.params.docId } });
    res.json({ message: 'Document removed.' });
  })
);

const measurementSchema = z.object({
  weightKg: z.coerce.number().positive(),
  heightCm: z.coerce.number().positive(),
  bodyFatPct: z.coerce.number().min(0).max(70).optional(),
  chestCm: z.coerce.number().positive().optional(),
  waistCm: z.coerce.number().positive().optional(),
  hipsCm: z.coerce.number().positive().optional(),
  bicepsCm: z.coerce.number().positive().optional(),
  thighsCm: z.coerce.number().positive().optional(),
  notes: z.string().optional(),
  recordedAt: z.string().optional(),
});

router.post(
  '/:id/measurements',
  authenticate,
  validate(measurementSchema),
  asyncHandler(async (req, res) => {
    const canWrite =
      req.user?.role === 'SUPER_ADMIN' ||
      req.user?.permissions.includes('members.write') ||
      req.user?.memberId === req.params.id;
    if (!canWrite) throw new AppError('Forbidden: insufficient permissions.', 403);
    const bmi = calculateBmi(req.body.weightKg, req.body.heightCm);
    const m = await prisma.bodyMeasurement.create({
      data: {
        memberId: req.params.id,
        ...req.body,
        bmi,
        recordedAt: req.body.recordedAt ? new Date(req.body.recordedAt) : new Date(),
      },
    });
    res.status(201).json(m);
  })
);

router.post(
  '/:id/progress-photos',
  authenticate,
  upload.single('file'),
  asyncHandler(async (req, res) => {
    const canWrite =
      req.user?.role === 'SUPER_ADMIN' ||
      req.user?.permissions.includes('members.write') ||
      req.user?.memberId === req.params.id;
    if (!canWrite) throw new AppError('Forbidden: insufficient permissions.', 403);
    if (!req.file) throw new AppError('Photo file required.', 400);
    const p = await prisma.progressPhoto.create({
      data: {
        memberId: req.params.id,
        stage: String(req.body.stage || 'PROGRESS'),
        caption: req.body.caption ? String(req.body.caption) : null,
        weightKg: req.body.weightKg ? Number(req.body.weightKg) : null,
        photoUrl: `/uploads/${req.file.filename}`,
      },
    });
    res.status(201).json(p);
  })
);

export default router;
