export const ALL_MODULES = [
  'dashboard',
  'members',
  'attendance',
  'notifications',
  'settings',
  'portal',
] as const;

export type AppModule = (typeof ALL_MODULES)[number];

export interface PermissionDef {
  code: string;
  module: AppModule;
  description: string;
}

export const PERMISSIONS: PermissionDef[] = [
  { code: 'dashboard.read', module: 'dashboard', description: 'View dashboard overview and analytics' },
  { code: 'members.read', module: 'members', description: 'View member directory and profiles' },
  { code: 'members.write', module: 'members', description: 'Add, edit, and manage member profiles' },
  { code: 'members.delete', module: 'members', description: 'Archive or delete member records' },
  { code: 'attendance.read', module: 'attendance', description: 'View attendance logs and Gym Desk QR' },
  { code: 'attendance.write', module: 'attendance', description: 'Check in/out members and rotate Desk QR' },
  { code: 'notifications.read', module: 'notifications', description: 'View alerts, announcements, and feedback' },
  { code: 'notifications.write', module: 'notifications', description: 'Send alerts and resolve member feedback' },
  { code: 'settings.read', module: 'settings', description: 'View settings, users, roles, and audit logs' },
  { code: 'settings.write', module: 'settings', description: 'Manage settings, users, and role permissions' },
  { code: 'portal.access', module: 'portal', description: 'Access member portal and Desk QR check-in' },
];

export const ACTIVE_PERMISSION_CODES = PERMISSIONS.map((p) => p.code);

export const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  SUPER_ADMIN: ACTIVE_PERMISSION_CODES,
  GYM_OWNER: [
    'dashboard.read',
    'members.read',
    'members.write',
    'attendance.read',
    'attendance.write',
    'notifications.read',
    'notifications.write',
  ],
  MEMBER: ['portal.access'],
};
