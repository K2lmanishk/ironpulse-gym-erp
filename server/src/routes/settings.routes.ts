import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma';
import { authenticate, requirePermission } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { asyncHandler } from '../middleware/errorHandler';
import { hashPassword } from '../utils/auth';
import { logAudit } from '../middleware/audit';
import { ACTIVE_PERMISSION_CODES } from '../config/permissions';

const router = Router();

router.get(
  '/overview',
  authenticate,
  requirePermission('settings.read'),
  asyncHandler(async (_req, res) => {
    const allowedRoles = ['SUPER_ADMIN', 'GYM_OWNER', 'MEMBER'];
    const [settings, roles, permissions, users, auditLogs] = await Promise.all([
      prisma.systemSetting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] }),
      prisma.role.findMany({
        where: { name: { in: allowedRoles } },
        include: {
          permissions: {
            where: { permission: { code: { in: ACTIVE_PERMISSION_CODES } } },
            include: { permission: true },
          },
          _count: { select: { users: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.permission.findMany({
        where: { code: { in: ACTIVE_PERMISSION_CODES } },
        orderBy: [{ module: 'asc' }, { code: 'asc' }],
      }),
      prisma.user.findMany({
        where: { deletedAt: null },
        include: { role: { select: { name: true, displayName: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 80, include: { user: { select: { fullName: true, email: true } } } }),
    ]);

    const safeUsers = users.map(({ passwordHash: _ph, ...u }) => u);
    res.json({ settings, roles, permissions, users: safeUsers, branches: [], auditLogs });
  })
);

router.put(
  '/roles/:id/permissions',
  authenticate,
  requirePermission('settings.write'),
  validate(z.object({ permissionIds: z.array(z.string()) })),
  asyncHandler(async (req, res) => {
    const role = await prisma.role.findUnique({ where: { id: req.params.id } });
    if (!role) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }

    const allowedPerms = await prisma.permission.findMany({
      where: { code: { in: ACTIVE_PERMISSION_CODES } },
      select: { id: true, code: true },
    });
    const allowedIdSet = new Set(allowedPerms.map((p) => p.id));
    let finalIds = Array.from(new Set((req.body.permissionIds as string[]).filter((id) => allowedIdSet.has(id))));

    if (role.name === 'SUPER_ADMIN') {
      const requiredSet = new Set(
        allowedPerms.filter((p) => p.code === 'settings.read' || p.code === 'settings.write').map((p) => p.id)
      );
      finalIds = Array.from(new Set([...finalIds, ...requiredSet]));
    }

    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId: role.id } }),
      prisma.rolePermission.createMany({
        data: finalIds.map((permissionId) => ({ roleId: role.id, permissionId })),
      }),
    ]);

    await logAudit(req, 'UPDATE', 'RolePermission', role.id, `Updated ${finalIds.length} permissions for role ${role.displayName}`);
    res.json({ message: `Permissions updated for ${role.displayName}.`, count: finalIds.length });
  })
);

router.put(
  '/config',
  authenticate,
  requirePermission('settings.write'),
  validate(z.object({ settings: z.array(z.object({ key: z.string(), value: z.string() })) })),
  asyncHandler(async (req, res) => {
    const filtered = (req.body.settings as Array<{ key: string; value: string }>).filter(
      (s) => s.key !== 'DESK_QR_TOKEN'
    );
    for (const s of filtered) {
      await prisma.systemSetting.upsert({
        where: { key: s.key },
        update: { value: s.value },
        create: { key: s.key, value: s.value },
      });
    }
    await logAudit(req, 'UPDATE', 'SystemSetting', null, `Updated ${filtered.length} system settings`);
    res.json({ message: 'Settings saved successfully.' });
  })
);

router.post(
  '/users',
  authenticate,
  requirePermission('settings.write'),
  validate(z.object({ fullName: z.string().min(2), email: z.string().email(), phone: z.string().optional(), password: z.string().min(6), roleId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const hash = await hashPassword(req.body.password);
    const user = await prisma.user.create({
      data: { fullName: req.body.fullName, email: req.body.email.toLowerCase(), phone: req.body.phone || null, passwordHash: hash, roleId: req.body.roleId },
      select: { id: true, fullName: true, email: true, roleId: true, isActive: true },
    });
    await logAudit(req, 'CREATE', 'User', user.id, `Created user ${user.email}`);
    res.status(201).json(user);
  })
);

router.patch(
  '/users/:id/toggle',
  authenticate,
  requirePermission('settings.write'),
  asyncHandler(async (req, res) => {
    const u = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!u) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (u.id === req.user?.id && u.isActive) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }
    const updated = await prisma.user.update({ where: { id: u.id }, data: { isActive: !u.isActive }, select: { id: true, isActive: true } });
    res.json(updated);
  })
);

router.patch(
  '/users/:id/role',
  authenticate,
  requirePermission('settings.write'),
  validate(z.object({ roleId: z.string().min(1) })),
  asyncHandler(async (req, res) => {
    const u = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!u) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    const role = await prisma.role.findUnique({ where: { id: req.body.roleId } });
    if (!role) {
      res.status(404).json({ error: 'Role not found' });
      return;
    }
    if (u.id === req.user?.id && role.name !== 'SUPER_ADMIN') {
      res.status(400).json({ error: 'You cannot remove Super Admin role from your own account.' });
      return;
    }
    const updated = await prisma.user.update({
      where: { id: u.id },
      data: { roleId: role.id },
      select: { id: true, roleId: true, role: { select: { name: true, displayName: true } } },
    });
    await logAudit(req, 'UPDATE', 'User', u.id, `Changed role for ${u.email} to ${role.displayName}`);
    res.json(updated);
  })
);

router.put(
  '/users/:id',
  authenticate,
  requirePermission('settings.write'),
  validate(
    z.object({
      fullName: z.string().min(2).optional(),
      email: z.string().email().optional(),
      phone: z.string().optional().nullable(),
      password: z.string().min(6).optional().or(z.literal('')),
      roleId: z.string().min(1).optional(),
      isActive: z.boolean().optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const u = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!u || u.deletedAt) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    if (req.body.roleId) {
      const role = await prisma.role.findUnique({ where: { id: req.body.roleId } });
      if (!role) {
        res.status(404).json({ error: 'Role not found' });
        return;
      }
      if (u.id === req.user?.id && role.name !== 'SUPER_ADMIN') {
        res.status(400).json({ error: 'You cannot remove Super Admin role from your own account.' });
        return;
      }
    }

    if (u.id === req.user?.id && req.body.isActive === false) {
      res.status(400).json({ error: 'You cannot deactivate your own account.' });
      return;
    }

    const updateData: Record<string, unknown> = {};
    if (req.body.fullName !== undefined) updateData.fullName = req.body.fullName.trim();
    if (req.body.email !== undefined) updateData.email = req.body.email.toLowerCase().trim();
    if (req.body.phone !== undefined) updateData.phone = req.body.phone || null;
    if (req.body.roleId !== undefined) updateData.roleId = req.body.roleId;
    if (req.body.isActive !== undefined) updateData.isActive = req.body.isActive;
    if (req.body.password) updateData.passwordHash = await hashPassword(req.body.password);

    const updated = await prisma.user.update({
      where: { id: u.id },
      data: updateData,
      select: { id: true, fullName: true, email: true, phone: true, roleId: true, isActive: true, role: { select: { name: true, displayName: true } } },
    });
    await logAudit(req, 'UPDATE', 'User', u.id, `Updated user ${updated.email}`);
    res.json(updated);
  })
);

router.delete(
  '/users/:id',
  authenticate,
  requirePermission('settings.write'),
  asyncHandler(async (req, res) => {
    const u = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!u || u.deletedAt) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    if (u.id === req.user?.id) {
      res.status(400).json({ error: 'You cannot delete your own account.' });
      return;
    }
    await prisma.user.update({
      where: { id: u.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    await logAudit(req, 'DELETE', 'User', u.id, `Deleted user ${u.email}`);
    res.json({ message: 'User deleted successfully.' });
  })
);

// JSON Full Data Backup Export
router.get(
  '/backup',
  authenticate,
  requirePermission('settings.write'),
  asyncHandler(async (req, res) => {
    const [plans, members, memberships, attendance, notifications, feedback, settings] = await Promise.all([
      prisma.membershipPlan.findMany(),
      prisma.member.findMany(),
      prisma.membership.findMany(),
      prisma.attendance.findMany(),
      prisma.notification.findMany(),
      prisma.feedback.findMany(),
      prisma.systemSetting.findMany(),
    ]);
    await logAudit(req, 'BACKUP', 'System', null, 'Exported full ERP JSON database backup');
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="ironpulse-backup-${new Date().toISOString().slice(0, 10)}.json"`);
    res.json({
      exportedAt: new Date().toISOString(),
      counts: { members: members.length, attendance: attendance.length, notifications: notifications.length, feedback: feedback.length },
      data: { plans, members, memberships, attendance, notifications, feedback, settings },
    });
  })
);

export default router;
