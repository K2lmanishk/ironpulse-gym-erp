import React, { useEffect, useState } from 'react';
import { Save, Download, Shield, UserPlus, Pencil, Trash2 } from 'lucide-react';
import { api, apiDownload } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader, Tabs } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function SettingsPage() {
  const { hasPermission, user: currentUser } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState('config');
  const [loading, setLoading] = useState(true);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [rolePerms, setRolePerms] = useState<Record<string, string[]>>({});
  const [savingRoleId, setSavingRoleId] = useState<string | null>(null);
  const [showUser, setShowUser] = useState(false);
  const [uForm, setUForm] = useState({ fullName: '', email: '', password: '', roleId: '', branchId: '' });
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editUserForm, setEditUserForm] = useState({ fullName: '', email: '', phone: '', password: '', roleId: '', isActive: true });

  const load = async () => {
    setLoading(true);
    try {
      const res = await api<any>('/api/settings/overview');
      setData(res);
      const map: Record<string, string> = {};
      for (const s of res.settings) map[s.key] = s.value;
      setEdits(map);
      const rMap: Record<string, string[]> = {};
      for (const r of res.roles) {
        rMap[r.id] = (r.permissions || []).map((rp: any) => rp.permissionId || rp.permission?.id).filter(Boolean);
      }
      setRolePerms(rMap);
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const toggleRolePerm = (roleId: string, permId: string) => {
    setRolePerms((prev) => {
      const cur = prev[roleId] || [];
      const next = cur.includes(permId) ? cur.filter((id) => id !== permId) : [...cur, permId];
      return { ...prev, [roleId]: next };
    });
  };

  const saveRolePerms = async (role: any) => {
    setSavingRoleId(role.id);
    try {
      await api(`/api/settings/roles/${role.id}/permissions`, {
        method: 'PUT',
        body: JSON.stringify({ permissionIds: rolePerms[role.id] || [] }),
      });
      toast(`Permissions saved for ${role.displayName}!`, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSavingRoleId(null);
    }
  };

  const saveConfig = async () => {
    try {
      await api('/api/settings/config', { method: 'PUT', body: JSON.stringify({ settings: Object.entries(edits).map(([key, value]) => ({ key, value })) }) });
      toast('System settings saved!', 'success'); load();
    } catch (err: any) { toast(err.message, 'error'); }
  };

  const addUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/settings/users', { method: 'POST', body: JSON.stringify({ ...uForm, branchId: uForm.branchId || null }) });
      toast('User account created!', 'success'); setShowUser(false); load();
    } catch (err: any) { toast(err.message, 'error'); }
  };

  const changeUserRole = async (userId: string, roleId: string) => {
    try {
      await api(`/api/settings/users/${userId}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ roleId }),
      });
      toast('User role updated!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const openEditUser = (u: any) => {
    setEditingUser(u);
    setEditUserForm({
      fullName: u.fullName || '',
      email: u.email || '',
      phone: u.phone || '',
      password: '',
      roleId: u.roleId || '',
      isActive: u.isActive !== false,
    });
  };

  const saveEditUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await api(`/api/settings/users/${editingUser.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          fullName: editUserForm.fullName,
          email: editUserForm.email,
          phone: editUserForm.phone || null,
          password: editUserForm.password || undefined,
          roleId: editUserForm.roleId,
          isActive: editUserForm.isActive,
        }),
      });
      toast('User updated successfully!', 'success');
      setEditingUser(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const deleteUser = async (u: any) => {
    if (!window.confirm(`Delete user "${u.fullName}" (${u.email})?`)) return;
    try {
      await api(`/api/settings/users/${u.id}`, { method: 'DELETE' });
      toast('User deleted successfully!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading || !data) return <LoadingState />;

  const visibleSettings = (data.settings || []).filter(
    (s: any) => !String(s.key).toLowerCase().includes('gst') && !String(s.group).toLowerCase().includes('gst')
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings, RBAC & Audit Logs"
        subtitle="Manage system settings, user accounts, role permissions matrix & download backups."
        actions={
          hasPermission('settings.write') && (
            <>
              <button onClick={() => apiDownload('/api/settings/backup', `ironpulse-backup-${new Date().toISOString().slice(0, 10)}.json`)} className="btn-secondary">
                <Download className="w-4 h-4" /> Backup JSON
              </button>
              <button onClick={() => setShowUser(true)} className="btn-primary"><UserPlus className="w-4 h-4" /> Add User</button>
            </>
          )
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'config', label: 'Settings' },
          { id: 'users', label: 'Users', count: data.users.length },
          { id: 'roles', label: 'RBAC Roles', count: data.roles.length },
          { id: 'audit', label: 'Audit Logs', count: data.auditLogs.length },
        ]}
      />

      {tab === 'config' && (
        <div className="card p-6 space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleSettings.map((s: any) => (
              <div key={s.key}>
                <label className="label">{s.key.replace(/_/g, ' ')} <span className="text-[10px] text-zinc-500 lowercase">({s.group})</span></label>
                <input className="input" value={edits[s.key] ?? ''} onChange={(e) => setEdits({ ...edits, [s.key]: e.target.value })} />
                {s.description && <p className="text-[11px] text-zinc-500 mt-0.5">{s.description}</p>}
              </div>
            ))}
          </div>
          {hasPermission('settings.write') && (
            <button onClick={saveConfig} className="btn-primary"><Save className="w-4 h-4" /> Save All Settings</button>
          )}
        </div>
      )}

      {tab === 'users' && (
        <div className="card overflow-hidden overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="th">Name</th>
                <th className="th">Email</th>
                <th className="th">Role</th>
                <th className="th">Last Login</th>
                <th className="th">Status</th>
                {hasPermission('settings.write') && <th className="th text-right">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {data.users.map((u: any) => (
                <tr key={u.id}>
                  <td className="td font-semibold">{u.fullName}</td>
                  <td className="td text-xs">{u.email}</td>
                  <td className="td">
                    {hasPermission('settings.write') ? (
                      <select
                        className="input !py-1 !px-2 !text-xs !w-auto"
                        value={u.roleId || ''}
                        onChange={(e) => changeUserRole(u.id, e.target.value)}
                      >
                        {data.roles.map((r: any) => (
                          <option key={r.id} value={r.id}>{r.displayName}</option>
                        ))}
                      </select>
                    ) : (
                      <Badge label={u.role?.displayName} />
                    )}
                  </td>
                  <td className="td text-xs">{formatDateTime(u.lastLoginAt)}</td>
                  <td className="td"><Badge label={u.isActive ? 'ACTIVE' : 'INACTIVE'} /></td>
                  {hasPermission('settings.write') && (
                    <td className="td text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditUser(u)}
                          className="btn-secondary !py-1 !px-2 !text-xs"
                          title="Edit User"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={u.id === currentUser?.id}
                          onClick={() => deleteUser(u)}
                          className="btn-secondary !py-1 !px-2 !text-xs text-red-500 hover:border-red-500/50 disabled:opacity-35"
                          title={u.id === currentUser?.id ? 'Cannot delete your own account' : 'Delete User'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'roles' && (() => {
        const MODULE_LABELS: Record<string, string> = {
          dashboard: 'Dashboard',
          members: 'Members',
          attendance: 'Attendance & QR',
          notifications: 'Alerts & Feedbacks',
          settings: 'Settings & RBAC',
          portal: 'Member Portal',
        };
        const MODULE_ORDER = ['dashboard', 'members', 'attendance', 'notifications', 'settings', 'portal'];
        const grouped = MODULE_ORDER.map((mod) => ({
          mod,
          label: MODULE_LABELS[mod] || mod,
          items: (data.permissions || []).filter((p: any) => p.module === mod),
        })).filter((g) => g.items.length > 0);

        return (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.roles.map((r: any) => (
                <div key={r.id} className="card p-5 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold flex items-center gap-2">
                      <Shield className="w-4 h-4 text-red-500" /> {r.displayName}
                    </h3>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                      {r._count?.users} user{r._count?.users === 1 ? '' : 's'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">{r.description}</p>
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-red-400">
                      {(rolePerms[r.id] || []).length} / {data.permissions.length} permissions enabled
                    </span>
                    {hasPermission('settings.write') && (
                      <button
                        onClick={() => saveRolePerms(r)}
                        disabled={savingRoleId === r.id}
                        className="btn-primary !py-1 !px-2.5 !text-[11px]"
                      >
                        <Save className="w-3 h-3" />
                        {savingRoleId === r.id ? 'Saving...' : 'Save'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="card overflow-hidden overflow-x-auto">
              <div className="p-4 border-b border-slate-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-sm">Role-Based Access Control Matrix</h3>
                  <p className="text-xs text-zinc-400">
                    Configure which modules and actions each role (Super Admin, Gym Owner, Member) can access.
                  </p>
                </div>
                {hasPermission('settings.write') && (
                  <p className="text-[11px] text-zinc-500">
                    Core Super Admin RBAC settings are locked to prevent accidental lockout.
                  </p>
                )}
              </div>
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="th">Permission &amp; Description</th>
                    {data.roles.map((r: any) => (
                      <th key={r.id} className="th text-center w-36">{r.displayName}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {grouped.map((g) => (
                    <React.Fragment key={g.mod}>
                      <tr className="bg-slate-100/70 dark:bg-zinc-900/80">
                        <td
                          colSpan={1 + data.roles.length}
                          className="px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-red-500"
                        >
                          {g.label}
                        </td>
                      </tr>
                      {g.items.map((p: any) => (
                        <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/30">
                          <td className="td">
                            <p className="text-xs font-semibold text-slate-900 dark:text-zinc-100">{p.description}</p>
                            <p className="text-[10px] font-mono text-zinc-500 mt-0.5">{p.code}</p>
                          </td>
                          {data.roles.map((r: any) => {
                            const checked = (rolePerms[r.id] || []).includes(p.id);
                            const locked =
                              r.name === 'SUPER_ADMIN' &&
                              (p.code === 'settings.read' || p.code === 'settings.write');
                            return (
                              <td key={r.id} className="td text-center">
                                <input
                                  type="checkbox"
                                  className="w-4 h-4 accent-red-600 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                                  checked={checked}
                                  disabled={!hasPermission('settings.write') || locked}
                                  onChange={() => toggleRolePerm(r.id, p.id)}
                                />
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {tab === 'audit' && (
        <div className="card overflow-hidden overflow-x-auto">
          <table className="w-full">
            <thead><tr><th className="th">Time</th><th className="th">User</th><th className="th">Action</th><th className="th">Entity</th><th className="th">Summary</th></tr></thead>
            <tbody>
              {data.auditLogs.map((a: any) => (
                <tr key={a.id}>
                  <td className="td text-xs whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                  <td className="td text-xs font-medium">{a.user?.fullName || 'System'}</td>
                  <td className="td"><Badge label={a.action} className="!text-[10px]" /></td>
                  <td className="td text-xs font-mono">{a.entity}</td>
                  <td className="td text-xs">{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showUser} onClose={() => setShowUser(false)} title="Create ERP User Account" size="sm">
        <form onSubmit={addUser} className="space-y-3">
          <div><label className="label">Full Name *</label><input required className="input" value={uForm.fullName} onChange={(e) => setUForm({ ...uForm, fullName: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} /></div>
          <div><label className="label">Password *</label><input type="password" minLength={6} required className="input" value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} /></div>
          <div><label className="label">Role *</label><select required className="input" value={uForm.roleId} onChange={(e) => setUForm({ ...uForm, roleId: e.target.value })}><option value="">Select role...</option>{data.roles.map((r: any) => <option key={r.id} value={r.id}>{r.displayName}</option>)}</select></div>
          <button type="submit" className="btn-primary w-full">Create Account</button>
        </form>
      </Modal>
      <Modal open={Boolean(editingUser)} onClose={() => setEditingUser(null)} title="Edit User Account" size="sm">
        <form onSubmit={saveEditUser} className="space-y-3">
          <div><label className="label">Full Name *</label><input required className="input" value={editUserForm.fullName} onChange={(e) => setEditUserForm({ ...editUserForm, fullName: e.target.value })} /></div>
          <div><label className="label">Email *</label><input type="email" required className="input" value={editUserForm.email} onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={editUserForm.phone} onChange={(e) => setEditUserForm({ ...editUserForm, phone: e.target.value })} /></div>
          <div><label className="label">New Password (leave blank to keep current)</label><input type="password" minLength={6} className="input" value={editUserForm.password} onChange={(e) => setEditUserForm({ ...editUserForm, password: e.target.value })} /></div>
          <div><label className="label">Role *</label><select required className="input" value={editUserForm.roleId} onChange={(e) => setEditUserForm({ ...editUserForm, roleId: e.target.value })}>{data.roles.map((r: any) => <option key={r.id} value={r.id}>{r.displayName}</option>)}</select></div>
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              className="w-4 h-4 accent-red-600"
              checked={editUserForm.isActive}
              disabled={editingUser?.id === currentUser?.id}
              onChange={(e) => setEditUserForm({ ...editUserForm, isActive: e.target.checked })}
            />
            Active account
          </label>
          <button type="submit" className="btn-primary w-full">Save Changes</button>
        </form>
      </Modal>
    </div>
  );
}
