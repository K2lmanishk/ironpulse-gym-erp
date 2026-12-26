export const ALL_MODULES = [
  'dashboard',
  'members',
  'memberships',
  'attendance',
  'finance',
  'trainers',
  'diets',
  'equipment',
  'inventory',
  'staff',
  'expenses',
  'classes',
  'notifications',
  'reports',
  'settings',
  'portal',
] as const;

export type AppModule = (typeof ALL_MODULES)[number];

export interface PermissionDef {
  code: string;
  module: string;
  description: string;
}

export const PERMISSIONS: PermissionDef[] = [
  { code: 'dashboard.read', module: 'dashboard', description: 'View real-time dashboard analytics' },
  { code: 'members.read', module: 'members', description: 'View member directory and profiles' },
  { code: 'members.write', module: 'members', description: 'Create, edit, and manage members' },
  { code: 'members.delete', module: 'members', description: 'Soft-delete members' },
  { code: 'memberships.read', module: 'memberships', description: 'View plans and active memberships' },
  { code: 'memberships.write', module: 'memberships', description: 'Manage plans, renewals, freezes, upgrades' },
  { code: 'attendance.read', module: 'attendance', description: 'View attendance logs and live floor' },
  { code: 'attendance.write', module: 'attendance', description: 'Perform QR and manual check-in/out' },
  { code: 'finance.read', module: 'finance', description: 'View payments, invoices, refunds, coupons' },
  { code: 'finance.write', module: 'finance', description: 'Collect payments, issue invoices, refunds' },
  { code: 'trainers.read', module: 'trainers', description: 'View trainers and PT sessions' },
  { code: 'trainers.write', module: 'trainers', description: 'Manage trainers, assignments, PT sessions' },
  { code: 'diets.read', module: 'diets', description: 'View food library and diet plans' },
  { code: 'diets.write', module: 'diets', description: 'Create and assign diet plans and water logs' },
  { code: 'equipment.read', module: 'equipment', description: 'View gym equipment and maintenance' },
  { code: 'equipment.write', module: 'equipment', description: 'Manage equipment and service schedules' },
  { code: 'inventory.read', module: 'inventory', description: 'View supplements, stock, suppliers' },
  { code: 'inventory.write', module: 'inventory', description: 'Manage stock-in, purchases, and sales' },
  { code: 'staff.read', module: 'staff', description: 'View employees, shifts, payroll, leave' },
  { code: 'staff.write', module: 'staff', description: 'Manage HR, salaries, and leave approvals' },
  { code: 'expenses.read', module: 'expenses', description: 'View gym expenses and P&L' },
  { code: 'expenses.write', module: 'expenses', description: 'Record and edit expenses' },
  { code: 'classes.read', module: 'classes', description: 'View group classes and bookings' },
  { code: 'classes.write', module: 'classes', description: 'Manage classes, capacity, and bookings' },
  { code: 'notifications.read', module: 'notifications', description: 'View notifications and feedback' },
  { code: 'notifications.write', module: 'notifications', description: 'Send reminders, manage templates/feedback' },
  { code: 'reports.read', module: 'reports', description: 'View and export analytical reports' },
  { code: 'settings.read', module: 'settings', description: 'View system settings and audit logs' },
  { code: 'settings.write', module: 'settings', description: 'Edit settings, users, roles, and backups' },
  { code: 'portal.access', module: 'portal', description: 'Access member self-service portal' },
];

export const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: PERMISSIONS.map((p) => p.code),
  GYM_OWNER: PERMISSIONS.map((p) => p.code),
  MEMBER: ['portal.access', 'classes.read'],
};
