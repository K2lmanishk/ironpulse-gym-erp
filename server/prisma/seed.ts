import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { PERMISSIONS, ROLE_PERMISSION_MAP } from '../src/config/permissions';
import { addDays, generateQrToken, generateReferralCode } from '../src/utils/helpers';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding IronPulse Gym ERP database (Supabase)...');

  // 1. Permissions
  const permMap: Record<string, string> = {};
  for (const p of PERMISSIONS) {
    const perm = await prisma.permission.upsert({
      where: { code: p.code },
      update: { module: p.module, description: p.description },
      create: p,
    });
    permMap[p.code] = perm.id;
  }

  // 2. Roles (Super Admin, Gym Owner, Member)
  const roleDefs = [
    { name: 'SUPER_ADMIN', displayName: 'Super Admin', description: 'Full administrative control including RBAC & system settings', isSystem: true },
    { name: 'GYM_OWNER', displayName: 'Gym Owner', description: 'Full gym operations, QR check-in/out, members, alerts & analytics', isSystem: true },
    { name: 'MEMBER', displayName: 'Member', description: 'Self-service member portal with QR ID card & attendance', isSystem: true },
  ];

  const roleMap: Record<string, string> = {};
  for (const rd of roleDefs) {
    const role = await prisma.role.upsert({
      where: { name: rd.name },
      update: { displayName: rd.displayName, description: rd.description },
      create: rd,
    });
    roleMap[rd.name] = role.id;

    const codes = ROLE_PERMISSION_MAP[rd.name] || [];
    for (const code of codes) {
      if (!permMap[code]) continue;
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permMap[code] } },
        update: {},
        create: { roleId: role.id, permissionId: permMap[code] },
      });
    }
  }

  // 3. System Settings (no GST)
  const settingsData = [
    { key: 'GYM_NAME', value: 'IronPulse Fitness', group: 'general', description: 'Primary gym brand name' },
    { key: 'GYM_PHONE', value: '+91 80 4123 8900', group: 'general', description: 'Front desk contact number' },
    { key: 'GYM_EMAIL', value: 'hello@ironpulse.in', group: 'general', description: 'Official support email' },
    { key: 'GYM_ADDRESS', value: '100 Feet Road, Indiranagar, Bengaluru', group: 'general', description: 'Gym street address' },
    { key: 'OPENING_TIME', value: '05:30', group: 'general', description: 'Daily opening time (24h)' },
    { key: 'CLOSING_TIME', value: '22:30', group: 'general', description: 'Daily closing time (24h)' },
    { key: 'ALLOW_DUPLICATE_CHECKIN', value: 'false', group: 'attendance', description: 'Prevent duplicate check-in when already inside' },
    { key: 'LATE_HOUR_CUTOFF', value: '21:00', group: 'attendance', description: 'Time after which visits count as late-hour' },
  ];

  for (const s of settingsData) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value, group: s.group, description: s.description },
      create: s,
    });
  }

  // 4. Users
  const adminHash = await bcrypt.hash('Admin@123', 10);
  const memberHash = await bcrypt.hash('Member@123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@ironpulse.in' },
    update: { roleId: roleMap['SUPER_ADMIN'], passwordHash: adminHash },
    create: {
      email: 'admin@ironpulse.in',
      passwordHash: adminHash,
      fullName: 'Aarav Sharma',
      phone: '+91 98450 11111',
      roleId: roleMap['SUPER_ADMIN'],
    },
  });

  await prisma.user.upsert({
    where: { email: 'owner@ironpulse.in' },
    update: { roleId: roleMap['GYM_OWNER'], passwordHash: adminHash },
    create: {
      email: 'owner@ironpulse.in',
      passwordHash: adminHash,
      fullName: 'Vikram Malhotra',
      phone: '+91 98450 22222',
      roleId: roleMap['GYM_OWNER'],
    },
  });

  const portalUser = await prisma.user.upsert({
    where: { email: 'member@ironpulse.in' },
    update: { roleId: roleMap['MEMBER'], passwordHash: memberHash },
    create: {
      email: 'member@ironpulse.in',
      passwordHash: memberHash,
      fullName: 'Rohan Verma',
      phone: '+91 98450 33333',
      roleId: roleMap['MEMBER'],
    },
  });

  // 5. Membership Plans
  const monthlyPlan = await prisma.membershipPlan.upsert({
    where: { code: 'PLAN-MONTHLY' },
    update: {},
    create: {
      code: 'PLAN-MONTHLY',
      name: 'Monthly Pro',
      durationDays: 30,
      price: 2500,
      features: JSON.stringify(['Full Gym Access', 'QR Check-In', 'Locker Access']),
    },
  });

  const annualPlan = await prisma.membershipPlan.upsert({
    where: { code: 'PLAN-ANNUAL' },
    update: {},
    create: {
      code: 'PLAN-ANNUAL',
      name: 'Annual Elite',
      durationDays: 365,
      price: 22000,
      features: JSON.stringify(['Full Gym Access', 'QR Check-In', 'Priority Support']),
    },
  });

  // 6. Members
  const today = new Date();
  const sampleMembers = [
    {
      memberCode: 'IP-2026-0001',
      fullName: 'Rohan Verma',
      email: 'member@ironpulse.in',
      phone: '+91 98450 33333',
      gender: 'MALE',
      fitnessGoal: 'MUSCLE_GAIN',
      status: 'ACTIVE',
      userId: portalUser.id,
      planId: annualPlan.id,
      endDays: 180,
    },
    {
      memberCode: 'IP-2026-0002',
      fullName: 'Ananya Iyer',
      email: 'ananya@example.com',
      phone: '+91 98450 44444',
      gender: 'FEMALE',
      fitnessGoal: 'WEIGHT_LOSS',
      status: 'ACTIVE',
      userId: null,
      planId: monthlyPlan.id,
      endDays: 22,
    },
    {
      memberCode: 'IP-2026-0003',
      fullName: 'Kabir Mehta',
      email: 'kabir@example.com',
      phone: '+91 98450 55555',
      gender: 'MALE',
      fitnessGoal: 'STRENGTH',
      status: 'ACTIVE',
      userId: null,
      planId: monthlyPlan.id,
      endDays: 5,
    },
    {
      memberCode: 'IP-2026-0004',
      fullName: 'Priya Nair',
      email: 'priya@example.com',
      phone: '+91 98450 66666',
      gender: 'FEMALE',
      fitnessGoal: 'GENERAL_FITNESS',
      status: 'EXPIRED',
      userId: null,
      planId: monthlyPlan.id,
      endDays: -3,
    },
  ];

  const createdMembers: any[] = [];
  for (const sm of sampleMembers) {
    const member = await prisma.member.upsert({
      where: { memberCode: sm.memberCode },
      update: {},
      create: {
        memberCode: sm.memberCode,
        qrToken: generateQrToken(sm.memberCode),
        fullName: sm.fullName,
        email: sm.email,
        phone: sm.phone,
        gender: sm.gender,
        fitnessGoal: sm.fitnessGoal,
        status: sm.status,
        referralCode: generateReferralCode(sm.fullName),
        userId: sm.userId,
      },
    });
    createdMembers.push(member);

    const existingMembership = await prisma.membership.findFirst({ where: { memberId: member.id } });
    if (!existingMembership) {
      await prisma.membership.create({
        data: {
          memberId: member.id,
          planId: sm.planId,
          startDate: addDays(today, -25),
          endDate: addDays(today, sm.endDays),
          originalEndDate: addDays(today, sm.endDays),
          status: sm.status === 'EXPIRED' ? 'EXPIRED' : 'ACTIVE',
          basePrice: sm.planId === annualPlan.id ? 22000 : 2500,
          totalAmount: sm.planId === annualPlan.id ? 22000 : 2500,
          amountPaid: sm.planId === annualPlan.id ? 22000 : 2500,
        },
      });
    }
  }

  // 7. Attendance (seed if empty)
  const attCount = await prisma.attendance.count();
  if (attCount === 0 && createdMembers.length >= 2) {
    await prisma.attendance.createMany({
      data: [
        {
          memberId: createdMembers[0].id,
          checkInTime: new Date(Date.now() - 45 * 60 * 1000),
          method: 'QR',
          status: 'ALLOWED',
        },
        {
          memberId: createdMembers[1].id,
          checkInTime: new Date(Date.now() - 180 * 60 * 1000),
          checkOutTime: new Date(Date.now() - 110 * 60 * 1000),
          durationMins: 70,
          method: 'QR',
          status: 'ALLOWED',
        },
      ],
    });
  }

  // 8. Notifications & Feedback (seed if empty)
  const notifCount = await prisma.notification.count();
  if (notifCount === 0 && createdMembers.length >= 3) {
    await prisma.notification.createMany({
      data: [
        {
          title: 'Membership Expiring Soon',
          message: 'Kabir Mehta (IP-2026-0003) membership expires in 5 days.',
          type: 'EXPIRY',
          priority: 'HIGH',
          memberId: createdMembers[2].id,
        },
        {
          title: 'Welcome to IronPulse',
          message: 'Use your Member QR card at the front desk for instant check-in.',
          type: 'ANNOUNCEMENT',
          priority: 'NORMAL',
        },
      ],
    });
  }

  const fbCount = await prisma.feedback.count();
  if (fbCount === 0 && createdMembers.length >= 1) {
    await prisma.feedback.create({
      data: {
        memberId: createdMembers[0].id,
        memberName: createdMembers[0].fullName,
        type: 'FEEDBACK',
        category: 'FACILITY',
        rating: 5,
        subject: 'Smooth QR check-in experience',
        message: 'Check-in at the desk is super fast now!',
        status: 'OPEN',
      },
    });
  }

  console.log('✅ Supabase seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('❌ Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
