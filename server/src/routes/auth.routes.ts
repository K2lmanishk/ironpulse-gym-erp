import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { validate } from '../middleware/validate';
import { authenticate } from '../middleware/auth';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { hashPassword, verifyPassword, signToken } from '../utils/auth';
import { logAudit } from '../middleware/audit';
import {
  addDays,
  calculateGstSplit,
  generateCode,
  generateQrToken,
  generateReferralCode,
} from '../utils/helpers';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

router.post(
  '/login',
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        member: { select: { id: true, memberCode: true } },
      },
    });

    if (!user || user.deletedAt || !user.isActive) {
      throw new AppError('Invalid email or account is inactive.', 401);
    }

    const ok = await verifyPassword(password, user.passwordHash);
    if (!ok) {
      throw new AppError('Invalid email or password.', 401);
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role.name,
    });

    req.user = {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role.name,
      roleDisplayName: user.role.displayName,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
      memberId: user.member?.id ?? null,
    };

    await logAudit(req, 'LOGIN', 'User', user.id, `User ${user.fullName} (${user.role.displayName}) logged in`);

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        phone: user.phone,
        avatarUrl: user.avatarUrl,
        role: user.role.name,
        roleDisplayName: user.role.displayName,
        permissions: user.role.permissions.map((rp) => rp.permission.code),
        memberId: user.member?.id ?? null,
      },
    });
  })
);

const publicRegisterSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().min(8),
  password: z.string().min(6),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).default('MALE'),
  planId: z.string().min(1),
  fitnessGoal: z.string().optional(),
  referralCode: z.string().optional(),
  couponCode: z.string().optional(),
  paymentMethod: z.enum(['UPI', 'CARD', 'ONLINE', 'BANK_TRANSFER']).default('UPI'),
});

router.post(
  '/register',
  validate(publicRegisterSchema),
  asyncHandler(async (req, res) => {
    if (process.env.ALLOW_PUBLIC_REGISTER !== 'true') {
      throw new AppError('Public self-registration is disabled. Please contact the gym front desk.', 403);
    }
    const data = req.body;
    const email = data.email.toLowerCase();

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) throw new AppError('An account with this email already exists.', 409);

    const plan = await prisma.membershipPlan.findUnique({ where: { id: data.planId } });
    if (!plan || !plan.isActive) throw new AppError('Selected membership plan is unavailable.', 404);

    const memberRole = await prisma.role.findUnique({ where: { name: 'MEMBER' } });
    if (!memberRole) throw new AppError('MEMBER role not configured.', 500);

    let referrer = null;
    if (data.referralCode) {
      referrer = await prisma.member.findUnique({ where: { referralCode: data.referralCode.toUpperCase() } });
    }

    let discountAmount = 0;
    let appliedCoupon: string | null = null;
    if (data.couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: data.couponCode.toUpperCase() } });
      if (coupon && coupon.isActive && (!coupon.validUntil || coupon.validUntil >= new Date()) && coupon.usedCount < coupon.usageLimit) {
        const raw = coupon.discountType === 'PERCENT' ? (plan.price * coupon.discountValue) / 100 : coupon.discountValue;
        discountAmount = Math.min(raw, coupon.maxDiscount ?? raw, plan.price);
        appliedCoupon = coupon.code;
        await prisma.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
      }
    }

    const subtotal = Math.max(0, plan.price + plan.admissionFee - discountAmount);
    const gst = calculateGstSplit(subtotal, plan.gstPercent);
    const startDate = new Date();
    const endDate = addDays(startDate, plan.durationDays);
    const memberCount = await prisma.member.count();
    const memberCode = generateCode('IP', memberCount + 1);
    const passwordHash = await hashPassword(data.password);

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          fullName: data.fullName,
          phone: data.phone,
          passwordHash,
          roleId: memberRole.id,
        },
      });

      const member = await tx.member.create({
        data: {
          memberCode,
          qrToken: generateQrToken(),
          fullName: data.fullName,
          email,
          phone: data.phone,
          gender: data.gender,
          fitnessGoal: data.fitnessGoal || 'GENERAL_FITNESS',
          status: 'ACTIVE',
          referralCode: generateReferralCode(data.fullName),
          referredById: referrer?.id ?? null,
          rewardPoints: referrer ? 150 : 50,
          userId: user.id,
        },
      });

      if (referrer) {
        await tx.member.update({
          where: { id: referrer.id },
          data: { rewardPoints: { increment: 250 } },
        });
      }

      const membership = await tx.membership.create({
        data: {
          memberId: member.id,
          planId: plan.id,
          startDate,
          endDate,
          originalEndDate: endDate,
          status: 'ACTIVE',
          basePrice: plan.price + plan.admissionFee,
          discountAmount,
          couponCode: appliedCoupon,
          taxAmount: gst.totalTax,
          totalAmount: gst.grandTotal,
          amountPaid: gst.grandTotal,
          balanceDue: 0,
        },
      });

      const payCount = await tx.payment.count();
      const payment = await tx.payment.create({
        data: {
          receiptNumber: generateCode('RCP', payCount + 100),
          memberId: member.id,
          membershipId: membership.id,
          amount: gst.grandTotal,
          taxAmount: gst.totalTax,
          discountAmount,
          paymentMethod: data.paymentMethod,
          paymentType: 'MEMBERSHIP',
          status: 'COMPLETED',
          referenceNo: `ONL${Date.now().toString().slice(-8)}`,
          collectedBy: 'Online Self-Service',
        },
      });

      const invCount = await tx.invoice.count();
      await tx.invoice.create({
        data: {
          invoiceNumber: generateCode('INV', invCount + 100),
          memberId: member.id,
          membershipId: membership.id,
          paymentId: payment.id,
          subtotal: plan.price + plan.admissionFee,
          discountAmount,
          cgstAmount: gst.cgstAmount,
          sgstAmount: gst.sgstAmount,
          totalTax: gst.totalTax,
          grandTotal: gst.grandTotal,
          amountPaid: gst.grandTotal,
          balanceDue: 0,
          status: 'PAID',
          lineItems: JSON.stringify([{ description: `${plan.name} (Online Registration)`, qty: 1, unitPrice: plan.price + plan.admissionFee, total: plan.price + plan.admissionFee }]),
        },
      });

      await tx.membershipHistory.create({
        data: {
          memberId: member.id,
          membershipId: membership.id,
          action: 'ACTIVATED',
          details: `Online registration with ${plan.name} (₹${gst.grandTotal})`,
          newEndDate: endDate,
          performedBy: 'Self-Service Portal',
        },
      });

      await tx.notification.create({
        data: {
          title: 'New Online Registration',
          message: `${data.fullName} (${memberCode}) registered online for ${plan.name}.`,
          type: 'GENERAL',
          memberId: member.id,
          priority: 'NORMAL',
        },
      });

      return { user, member, membership, payment };
    });

    const token = signToken({
      userId: result.user.id,
      email: result.user.email,
      role: 'MEMBER',
    });

    res.status(201).json({
      token,
      memberCode: result.member.memberCode,
      user: {
        id: result.user.id,
        email: result.user.email,
        fullName: result.user.fullName,
        role: 'MEMBER',
        roleDisplayName: 'Member',
        permissions: ['portal.access'],
        memberId: result.member.id,
      },
    });
  })
);

// Options for authenticated staff/members
router.get(
  '/register-options',
  authenticate,
  asyncHandler(async (_req, res) => {
    const plans = await prisma.membershipPlan.findMany({ where: { isActive: true }, orderBy: { price: 'asc' } });
    res.json({ branches: [], plans });
  })
);

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
        member: { select: { id: true, memberCode: true, qrToken: true } },
      },
    });
    if (!user) throw new AppError('User not found', 404);
    res.json({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      role: user.role.name,
      roleDisplayName: user.role.displayName,
      permissions: user.role.permissions.map((rp) => rp.permission.code),
      memberId: user.member?.id ?? null,
      memberCode: user.member?.memberCode ?? null,
    });
  })
);

router.post(
  '/change-password',
  authenticate,
  validate(z.object({ currentPassword: z.string().min(4), newPassword: z.string().min(6) })),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) throw new AppError('User not found', 404);
    const ok = await verifyPassword(req.body.currentPassword, user.passwordHash);
    if (!ok) throw new AppError('Current password is incorrect.', 400);
    const passwordHash = await hashPassword(req.body.newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
    await logAudit(req, 'UPDATE', 'User', user.id, 'User changed account password');
    res.json({ message: 'Password updated successfully.' });
  })
);

export default router;
