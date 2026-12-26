import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserPlus,
  Search,
  Download,
  Eye,
  Trash2,
  QrCode,
  Loader2,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { api, apiDownload } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, ConfirmDialog, EmptyState, LoadingState, Modal, PageHeader } from '../components/ui';
import { formatDate, formatINR } from '../utils/format';

export function MembersPage() {
  const { activeBranchId, branches, hasPermission } = useAuth();
  const { toast } = useToast();
  const [data, setData] = useState<any>({ items: [], total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [trainers, setTrainers] = useState<any[]>([]);

  const emptyForm = {
    fullName: '',
    phone: '',
    email: '',
    gender: 'MALE',
    dateOfBirth: '',
    bloodGroup: 'O+',
    address: '',
    city: 'Bengaluru',
    emergencyContactName: '',
    emergencyContactPhone: '',
    emergencyRelation: 'Spouse',
    medicalConditions: '',
    fitnessGoal: 'GENERAL_FITNESS',
    fitnessLevel: 'BEGINNER',
    branchId: branches[0]?.id || '',
    planId: '',
    trainerId: '',
    paymentMethod: 'UPI',
    amountPaid: '',
    couponCode: '',
    referredByCode: '',
  };
  const [form, setForm] = useState<any>(emptyForm);

  const load = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: '15',
        branchId: activeBranchId,
        status,
        search,
      });
      const res = await api(`/api/members?${qs.toString()}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, status, activeBranchId]);

  useEffect(() => {
    api<{ plans: any[] }>('/api/auth/register-options')
      .then((res) => setPlans((res.plans || []).filter((x: any) => x.isActive !== false)))
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    load();
  };

  const selectedPlan = plans.find((p) => p.id === form.planId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        branchId: form.branchId || (activeBranchId !== 'ALL' ? activeBranchId : branches[0]?.id),
        amountPaid: form.amountPaid !== '' ? Number(form.amountPaid) : undefined,
        planId: form.planId || undefined,
        trainerId: form.trainerId || undefined,
      };
      const created = await api<any>('/api/members', { method: 'POST', body: JSON.stringify(payload) });
      toast(`Member ${created.fullName} (${created.memberCode}) added!`, 'success');
      setShowAdd(false);
      setForm(emptyForm);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api(`/api/members/${deleteTarget.id}`, { method: 'DELETE' });
      toast('Member archived successfully.', 'success');
      setDeleteTarget(null);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Member Directory"
        subtitle={`${data.total} registered members • Search, filter, inspect 360° profiles & print QR cards.`}
        actions={
          <>
            <button
              onClick={() => apiDownload(`/api/members/export?branchId=${activeBranchId}`, 'ironpulse-members.csv')}
              className="btn-secondary"
            >
              <Download className="w-4 h-4" /> Export CSV
            </button>
            {hasPermission('members.write') && (
              <button
                onClick={() => {
                  setForm({ ...emptyForm, branchId: activeBranchId !== 'ALL' ? activeBranchId : branches[0]?.id || '' });
                  setShowAdd(true);
                }}
                className="btn-primary"
              >
                <UserPlus className="w-4 h-4" /> Add Member
              </button>
            )}
          </>
        }
      />

      {/* Filter Toolbar */}
      <div className="card p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <form onSubmit={handleSearch} className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID (IP-2026-...), phone..."
              className="input !pl-9"
            />
          </div>
          <button type="submit" className="btn-secondary">Search</button>
        </form>

        <div className="flex flex-wrap gap-2">
          {['ALL', 'ACTIVE', 'EXPIRED', 'FROZEN', 'INACTIVE'].map((st) => (
            <button
              key={st}
              onClick={() => {
                setStatus(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition border ${
                status === st
                  ? 'bg-red-600 text-white border-red-600'
                  : 'border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingState />
        ) : data.items.length === 0 ? (
          <EmptyState title="No members found" description="Try adjusting your search or filter criteria." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="th">Member</th>
                  <th className="th">ID & Branch</th>
                  <th className="th">Current Plan</th>
                  <th className="th">Trainer</th>
                  <th className="th">Due</th>
                  <th className="th">Status</th>
                  <th className="th text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((m: any) => {
                  const latest = m.memberships?.[0];
                  const trainer = m.trainerAssignments?.[0]?.trainer;
                  return (
                    <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40 transition">
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-red-600/15 border border-red-500/25 flex items-center justify-center font-bold text-xs text-red-500 shrink-0">
                            {m.photoUrl ? (
                              <img src={m.photoUrl} alt={m.fullName} className="w-9 h-9 rounded-full object-cover" />
                            ) : (
                              m.fullName.charAt(0)
                            )}
                          </div>
                          <div>
                            <Link to={`/members/${m.id}`} className="font-semibold hover:text-red-500">
                              {m.fullName}
                            </Link>
                            <p className="text-xs text-zinc-500">{m.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td">
                        <p className="font-mono text-xs font-semibold text-red-500">{m.memberCode}</p>
                        <p className="text-xs text-zinc-500">{m.branch?.name}</p>
                      </td>
                      <td className="td">
                        <p className="text-xs font-semibold">{latest?.plan?.name || 'No Plan'}</p>
                        <p className="text-[11px] text-zinc-500">
                          {latest ? `Exp: ${formatDate(latest.endDate)}` : '—'}
                        </p>
                      </td>
                      <td className="td text-xs">{trainer?.fullName || <span className="text-zinc-500">Unassigned</span>}</td>
                      <td className="td text-xs font-semibold">
                        {latest?.balanceDue > 0 ? (
                          <span className="text-amber-500">{formatINR(latest.balanceDue)}</span>
                        ) : (
                          <span className="text-emerald-500">Cleared</span>
                        )}
                      </td>
                      <td className="td">
                        <Badge label={m.status} />
                      </td>
                      <td className="td text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link to={`/members/${m.id}`} className="btn-ghost !p-2" title="View 360° Profile & QR">
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link to={`/members/${m.id}?tab=card`} className="btn-ghost !p-2" title="QR Membership Card">
                            <QrCode className="w-4 h-4 text-red-500" />
                          </Link>
                          {hasPermission('members.delete') && (
                            <button onClick={() => setDeleteTarget(m)} className="btn-ghost !p-2 hover:!text-red-500" title="Archive">
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
          <span>
            Page {data.page} of {data.totalPages || 1} ({data.total} total)
          </span>
          <div className="flex gap-1.5">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary !p-1.5">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button disabled={page >= (data.totalPages || 1)} onClick={() => setPage((p) => p + 1)} className="btn-secondary !p-1.5">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add Member Modal */}
      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Register New Member" subtitle="Automatically generates Unique Member ID, QR token, GST invoice & referral code." size="lg">
        <form onSubmit={handleCreate} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className="label">Full Name *</label><input required className="input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>
            <div><label className="label">Phone *</label><input required className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><label className="label">Gender</label><select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="MALE">Male</option><option value="FEMALE">Female</option><option value="OTHER">Other</option></select></div>
            <div><label className="label">Date of Birth</label><input type="date" className="input" value={form.dateOfBirth} onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })} /></div>
            <div><label className="label">Blood Group</label><input className="input" value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })} /></div>
            <div><label className="label">Branch *</label><select required className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label className="label">Fitness Goal</label><select className="input" value={form.fitnessGoal} onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })}><option value="GENERAL_FITNESS">General Fitness</option><option value="WEIGHT_LOSS">Weight Loss</option><option value="MUSCLE_GAIN">Muscle Gain</option><option value="STRENGTH">Strength</option><option value="ENDURANCE">Endurance</option><option value="REHAB">Rehab</option></select></div>
            <div><label className="label">Assign Trainer</label><select className="input" value={form.trainerId} onChange={(e) => setForm({ ...form, trainerId: e.target.value })}><option value="">Unassigned</option>{trainers.map((t) => <option key={t.id} value={t.id}>{t.fullName}</option>)}</select></div>
            <div><label className="label">Emergency Name</label><input className="input" value={form.emergencyContactName} onChange={(e) => setForm({ ...form, emergencyContactName: e.target.value })} /></div>
            <div><label className="label">Emergency Phone</label><input className="input" value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} /></div>
            <div><label className="label">Medical Conditions</label><input className="input" placeholder="None / details" value={form.medicalConditions} onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })} /></div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800 space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-red-500">Initial Membership & Payment (Optional)</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="label">Plan</label>
                <select className="input" value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
                  <option value="">Skip for now</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({formatINR(p.price)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Method</label>
                <select className="input" value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}>
                  <option value="UPI">UPI</option><option value="CASH">Cash</option><option value="CARD">Card</option><option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="label">Amount Paid (Blank=Full)</label>
                <input type="number" className="input" placeholder={selectedPlan ? String(Math.round((selectedPlan.price + selectedPlan.admissionFee) * (1 + selectedPlan.gstPercent / 100))) : '0'} value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} />
              </div>
              <div>
                <label className="label">Coupon / Referral</label>
                <input className="input" placeholder="PULSE20" value={form.couponCode} onChange={(e) => setForm({ ...form, couponCode: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2.5">
            <button type="button" className="btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Member
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Archive Member"
        message={`Are you sure you want to archive ${deleteTarget?.fullName} (${deleteTarget?.memberCode})? Their payment and attendance history will be preserved.`}
        confirmLabel="Archive Member"
      />
    </div>
  );
}
