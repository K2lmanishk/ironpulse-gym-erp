import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Printer,
  Upload,
  Plus,
  Dumbbell,
  Utensils,
  CreditCard,
  Activity,
  FileText,
  Scale,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal, Tabs } from '../components/ui';
import { formatDate, formatDateTime, formatINR, getBmiCategory } from '../utils/format';

export function MemberDetailPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [member, setMember] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(searchParams.get('tab') || 'overview');
  const [showMeasure, setShowMeasure] = useState(false);
  const [mForm, setMForm] = useState({ weightKg: '', heightCm: '175', bodyFatPct: '', chestCm: '', waistCm: '', bicepsCm: '' });
  const [plans, setPlans] = useState<any[]>([]);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planSaving, setPlanSaving] = useState(false);
  const [pForm, setPForm] = useState({ planId: '', mode: 'CHANGE', amountPaid: '', paymentMethod: 'UPI', notes: '' });

  const load = async () => {
    setLoading(true);
    try {
      const data = await api(`/api/members/${id}`);
      setMember(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    api<{ plans: any[] }>('/api/auth/register-options')
      .then((res) => {
        const list = res.plans || [];
        setPlans(list);
        if (list.length > 0) {
          setPForm((f) => ({ ...f, planId: f.planId || list[0].id }));
        }
      })
      .catch(() => {});
  }, [id]);

  const openPlanModal = (defaultMode: 'CHANGE' | 'RENEW' | 'ASSIGN' = 'CHANGE') => {
    const curPlanId = member?.memberships?.[0]?.planId || plans[0]?.id || '';
    const sel = plans.find((p) => p.id === curPlanId);
    setPForm({
      planId: curPlanId,
      mode: defaultMode,
      amountPaid: sel ? String(sel.price) : '',
      paymentMethod: 'UPI',
      notes: '',
    });
    setShowPlanModal(true);
  };

  const savePlanUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pForm.planId) return;
    setPlanSaving(true);
    try {
      const res = await api<any>(`/api/members/${id}/plan`, {
        method: 'POST',
        body: JSON.stringify({
          planId: pForm.planId,
          mode: pForm.mode,
          amountPaid: pForm.amountPaid !== '' ? Number(pForm.amountPaid) : undefined,
          paymentMethod: pForm.paymentMethod,
          notes: pForm.notes || undefined,
        }),
      });
      toast(res.message || 'Member plan updated!', 'success');
      setShowPlanModal(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setPlanSaving(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    try {
      await api(`/api/members/${id}/photo`, { method: 'POST', body: fd });
      toast('Profile photo updated!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('title', file.name);
    fd.append('docType', 'ID_PROOF');
    try {
      await api(`/api/members/${id}/documents`, { method: 'POST', body: fd });
      toast('Document uploaded!', 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const saveMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api(`/api/members/${id}/measurements`, {
        method: 'POST',
        body: JSON.stringify({
          weightKg: Number(mForm.weightKg),
          heightCm: Number(mForm.heightCm),
          bodyFatPct: mForm.bodyFatPct ? Number(mForm.bodyFatPct) : undefined,
          chestCm: mForm.chestCm ? Number(mForm.chestCm) : undefined,
          waistCm: mForm.waistCm ? Number(mForm.waistCm) : undefined,
          bicepsCm: mForm.bicepsCm ? Number(mForm.bicepsCm) : undefined,
        }),
      });
      toast('Body measurement recorded & BMI calculated!', 'success');
      setShowMeasure(false);
      setMForm({ weightKg: '', heightCm: '175', bodyFatPct: '', chestCm: '', waistCm: '', bicepsCm: '' });
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading || !member) return <LoadingState text="Loading 360° member profile..." />;

  const latestMs = member.memberships?.[0];
  const activeTrainer = member.trainerAssignments?.find((t: any) => t.isActive)?.trainer;
  const latestMeasure = member.measurements?.[member.measurements.length - 1];
  const bmiCat = latestMeasure ? getBmiCategory(latestMeasure.bmi) : null;

  return (
    <div className="space-y-5">
      <div className="no-print flex items-center justify-between gap-4">
        <Link to="/members" className="inline-flex items-center gap-1.5 text-sm text-zinc-400 hover:text-red-500">
          <ArrowLeft className="w-4 h-4" /> Back to Members
        </Link>
        <div className="flex gap-2">
          {hasPermission('members.write') && (
            <button onClick={() => openPlanModal(latestMs ? 'CHANGE' : 'ASSIGN')} className="btn-secondary !text-xs">
              <CreditCard className="w-3.5 h-3.5 text-emerald-500" /> {latestMs ? 'Update / Renew Plan' : 'Assign Plan'}
            </button>
          )}
          <label className="btn-secondary cursor-pointer !text-xs">
            <Upload className="w-3.5 h-3.5" /> Photo
            <input type="file" accept="image/*" hidden onChange={handlePhotoUpload} />
          </label>
          <button onClick={() => setTab('card')} className="btn-primary !text-xs">
            <Printer className="w-3.5 h-3.5" /> Membership Card
          </button>
        </div>
      </div>

      {/* Hero Profile Header */}
      <div className="no-print card p-6 flex flex-col md:flex-row items-start md:items-center gap-5">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-red-600/25 to-red-900/25 border border-red-500/30 flex items-center justify-center text-3xl font-extrabold text-red-500 shrink-0 overflow-hidden">
          {member.photoUrl ? (
            <img src={member.photoUrl} alt={member.fullName} className="w-full h-full object-cover" />
          ) : (
            member.fullName.charAt(0)
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold">{member.fullName}</h1>
            <Badge label={member.status} />
            <span className="font-mono text-xs px-2 py-0.5 rounded-lg bg-zinc-800 text-red-400">{member.memberCode}</span>
          </div>
          <p className="text-sm text-zinc-400 mt-1">
            {member.phone} • {member.email || 'No email'}
          </p>
          <div className="flex flex-wrap gap-4 mt-3 text-xs text-zinc-400">
            <span>Goal: <strong className="text-zinc-200">{member.fitnessGoal?.replace('_', ' ')}</strong></span>
            <span>Trainer: <strong className="text-zinc-200">{activeTrainer?.fullName || 'Unassigned'}</strong></span>
            <span>Referral Code: <strong className="text-red-400 font-mono">{member.referralCode}</strong></span>
            <span>Points: <strong className="text-amber-400">{member.rewardPoints}</strong></span>
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-xs text-zinc-400">Active Plan</p>
          <p className="font-bold text-base">{latestMs?.plan?.name || 'None'}</p>
          {latestMs && <p className="text-xs text-zinc-400">Expires {formatDate(latestMs.endDate)}</p>}
        </div>
      </div>

      <div className="no-print">
        <Tabs
          active={tab}
          onChange={setTab}
          tabs={[
            { id: 'overview', label: 'Overview' },
            { id: 'memberships', label: 'Memberships', count: member.memberships?.length },
            { id: 'attendance', label: 'Attendance', count: member.attendance?.length },
            { id: 'payments', label: 'Payments', count: member.payments?.length },
            { id: 'diet', label: 'Diet Plans', count: member.dietPlans?.length },
            { id: 'progress', label: 'Body & BMI', count: member.measurements?.length },
            { id: 'docs', label: 'Documents', count: member.documents?.length },
            { id: 'card', label: 'QR ID Card' },
          ]}
        />
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="card p-5 space-y-2.5 text-sm">
            <h3 className="font-bold text-base mb-2">Personal & Emergency Contact</h3>
            <p><span className="text-zinc-500">Gender:</span> {member.gender}</p>
            <p><span className="text-zinc-500">DOB:</span> {formatDate(member.dateOfBirth)}</p>
            <p><span className="text-zinc-500">Blood Group:</span> {member.bloodGroup || '—'}</p>
            <p><span className="text-zinc-500">Address:</span> {member.address || '—'}, {member.city}</p>
            <p><span className="text-zinc-500">Emergency Contact:</span> {member.emergencyContactName} ({member.emergencyRelation}) — {member.emergencyContactPhone}</p>
            <p><span className="text-zinc-500">Joined:</span> {formatDate(member.joinDate)}</p>
          </div>
          <div className="card p-5 space-y-2.5 text-sm">
            <h3 className="font-bold text-base mb-2">Medical & Fitness History</h3>
            <p><span className="text-zinc-500">Fitness Level:</span> {member.fitnessLevel}</p>
            <p><span className="text-zinc-500">Medical Conditions:</span> {member.medicalConditions || 'None reported'}</p>
            <p><span className="text-zinc-500">Allergies:</span> {member.allergies || 'None reported'}</p>
            {latestMeasure && (
              <p>
                <span className="text-zinc-500">Latest Weight / BMI:</span>{' '}
                <strong>{latestMeasure.weightKg} kg</strong> • BMI <strong>{latestMeasure.bmi}</strong>{' '}
                <span className={bmiCat?.color}>({bmiCat?.label})</span>
              </p>
            )}
            <p><span className="text-zinc-500">Referrals Made:</span> {member.referrals?.length || 0}</p>
          </div>
        </div>
      )}

      {tab === 'memberships' && (
        <div className="space-y-4">
          {hasPermission('members.write') && (
            <div className="flex flex-wrap justify-end gap-2">
              {latestMs && (
                <button onClick={() => openPlanModal('RENEW')} className="btn-secondary !text-xs">
                  <CreditCard className="w-3.5 h-3.5 text-emerald-500" /> Renew Current Plan
                </button>
              )}
              <button onClick={() => openPlanModal(latestMs ? 'CHANGE' : 'ASSIGN')} className="btn-primary !text-xs">
                <Plus className="w-3.5 h-3.5" /> {latestMs ? 'Change / Upgrade Plan' : 'Assign Plan'}
              </button>
            </div>
          )}
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead><tr><th className="th">Plan</th><th className="th">Period</th><th className="th">Total</th><th className="th">Paid</th><th className="th">Balance</th><th className="th">Status</th></tr></thead>
              <tbody>
                {member.memberships.map((ms: any) => (
                  <tr key={ms.id}>
                    <td className="td font-semibold">{ms.plan?.name}</td>
                    <td className="td text-xs">{formatDate(ms.startDate)} → {formatDate(ms.endDate)}</td>
                    <td className="td">{formatINR(ms.totalAmount)}</td>
                    <td className="td text-emerald-500 font-medium">{formatINR(ms.amountPaid)}</td>
                    <td className="td text-amber-500 font-medium">{formatINR(ms.balanceDue)}</td>
                    <td className="td"><Badge label={ms.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card p-5">
            <h3 className="font-bold text-sm mb-3 flex items-center gap-2"><CreditCard className="w-4 h-4 text-red-500" /> Membership Lifecycle History</h3>
            <div className="space-y-2.5 text-xs">
              {member.membershipHistory.map((h: any) => (
                <div key={h.id} className="flex justify-between items-start border-b border-zinc-800/50 pb-2">
                  <div><Badge label={h.action} className="mr-2 !text-[10px]" /> <span>{h.details}</span></div>
                  <span className="text-zinc-500 shrink-0">{formatDateTime(h.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'attendance' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead><tr><th className="th">Check-In</th><th className="th">Check-Out</th><th className="th">Duration</th><th className="th">Method</th><th className="th">Status</th></tr></thead>
            <tbody>
              {member.attendance.map((a: any) => (
                <tr key={a.id}>
                  <td className="td text-xs">{formatDateTime(a.checkInTime)}</td>
                  <td className="td text-xs">{a.checkOutTime ? formatDateTime(a.checkOutTime) : <span className="text-emerald-400 font-semibold">Inside Gym</span>}</td>
                  <td className="td text-xs">{a.durationMins ? `${a.durationMins} min` : '—'}</td>
                  <td className="td text-xs">{a.method}</td>
                  <td className="td"><Badge label={a.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payments' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead><tr><th className="th">Receipt</th><th className="th">Date</th><th className="th">Type</th><th className="th">Method</th><th className="th">Amount</th><th className="th">Status</th></tr></thead>
            <tbody>
              {member.payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="td font-mono text-xs">{p.receiptNumber}</td>
                  <td className="td text-xs">{formatDate(p.paidAt)}</td>
                  <td className="td text-xs">{p.paymentType}</td>
                  <td className="td text-xs">{p.paymentMethod}</td>
                  <td className="td font-bold text-emerald-500">{formatINR(p.amount)}</td>
                  <td className="td"><Badge label={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'diet' && (
        <div className="space-y-4">
          {(member.dietPlans || []).length === 0 ? (
            <div className="card p-6 text-center text-xs text-zinc-500">No diet plans assigned yet.</div>
          ) : (
            (member.dietPlans || []).map((dp: any) => (
            <div key={dp.id} className="card p-5">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <h3 className="font-bold flex items-center gap-2"><Utensils className="w-4 h-4 text-emerald-500" /> {dp.title}</h3>
                  <p className="text-xs text-zinc-400">{dp.targetCalories} kcal • P: {dp.proteinGrams}g • C: {dp.carbsGrams}g • F: {dp.fatGrams}g • Water: {dp.waterLiters}L</p>
                </div>
              </div>
              <div className="space-y-2">
                {dp.details.map((m: any) => (
                  <div key={m.id} className="flex justify-between items-center p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 text-xs">
                    <div><strong className="text-red-400">{m.mealType}</strong> ({m.mealTime}) — {m.foodName}</div>
                    <div className="text-zinc-400">{m.calories} kcal • P:{m.proteinGrams}g</div>
                  </div>
                ))}
              </div>
            </div>
          )))}
        </div>
      )}

      {tab === 'progress' && (
        <div className="space-y-5">
          <div className="flex justify-between items-center">
            <h3 className="font-bold flex items-center gap-2"><Scale className="w-4 h-4 text-red-500" /> Weight, Body Fat & BMI Progress</h3>
            <button onClick={() => setShowMeasure(true)} className="btn-primary !text-xs">
              <Plus className="w-3.5 h-3.5" /> Record Measurement
            </button>
          </div>
          {member.measurements.length > 0 && (
            <div className="card p-5 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={member.measurements.map((m: any) => ({ ...m, label: formatDate(m.recordedAt) }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                  <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
                  <Legend />
                  <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#ef4444" strokeWidth={2.5} />
                  <Line type="monotone" dataKey="bodyFatPct" name="Body Fat (%)" stroke="#eab308" strokeWidth={2} />
                  <Line type="monotone" dataKey="bmi" name="BMI" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="card overflow-hidden">
            <table className="w-full">
              <thead><tr><th className="th">Date</th><th className="th">Weight</th><th className="th">Height</th><th className="th">BMI</th><th className="th">Body Fat</th><th className="th">Waist</th><th className="th">Chest</th></tr></thead>
              <tbody>
                {member.measurements.map((m: any) => (
                  <tr key={m.id}>
                    <td className="td text-xs">{formatDate(m.recordedAt)}</td>
                    <td className="td font-semibold">{m.weightKg} kg</td>
                    <td className="td text-xs">{m.heightCm} cm</td>
                    <td className="td font-semibold text-emerald-400">{m.bmi}</td>
                    <td className="td text-xs">{m.bodyFatPct ? `${m.bodyFatPct}%` : '—'}</td>
                    <td className="td text-xs">{m.waistCm ? `${m.waistCm} cm` : '—'}</td>
                    <td className="td text-xs">{m.chestCm ? `${m.chestCm} cm` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'docs' && (
        <div className="card p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold flex items-center gap-2"><FileText className="w-4 h-4 text-red-500" /> Member Documents</h3>
            <label className="btn-primary !text-xs cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Upload Document
              <input type="file" hidden onChange={handleDocUpload} />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {member.documents.length === 0 ? (
              <p className="text-xs text-zinc-500 col-span-full">No documents uploaded yet.</p>
            ) : (
              member.documents.map((d: any) => (
                <a key={d.id} href={d.fileUrl} target="_blank" rel="noreferrer" className="p-4 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:border-red-500/40 transition block">
                  <p className="font-semibold text-sm truncate">{d.title}</p>
                  <p className="text-xs text-zinc-500 mt-1">{d.docType} • {formatDate(d.uploadedAt)}</p>
                </a>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'card' && (
        <div className="flex flex-col items-center py-6 space-y-5">
          <div className="w-full max-w-md rounded-3xl overflow-hidden shadow-2xl border border-zinc-700 bg-gradient-to-br from-[#141418] via-[#1c0f12] to-[#09090b] text-white p-6">
            <div className="flex justify-between items-start mb-6">
              <div>
                <p className="text-lg font-black tracking-tight">IRON<span className="text-red-500">PULSE</span></p>
                <p className="text-[10px] tracking-[0.25em] uppercase text-zinc-400">Official Member Pass</p>
              </div>
              <Badge label={member.status} />
            </div>

            <div className="flex items-center gap-5">
              <div className="p-2.5 bg-white rounded-2xl shrink-0">
                <QRCodeSVG value={member.qrToken} size={110} />
              </div>
              <div className="min-w-0">
                <p className="text-xl font-extrabold truncate">{member.fullName}</p>
                <p className="font-mono text-sm text-red-400 font-bold mt-0.5">{member.memberCode}</p>
                <p className="text-xs text-zinc-300 mt-2">{latestMs?.plan?.name || 'No active plan'}</p>
                {latestMs && <p className="text-[11px] text-zinc-400 mt-0.5">Valid till: {formatDate(latestMs.endDate)}</p>}
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-zinc-800 flex justify-between text-[10px] text-zinc-500">
              <span>Token: {member.qrToken}</span>
              <span>Blood: {member.bloodGroup || '—'}</span>
            </div>
          </div>

          <button onClick={() => window.print()} className="no-print btn-primary">
            <Printer className="w-4 h-4" /> Print Membership Card
          </button>
        </div>
      )}

      <Modal open={showMeasure} onClose={() => setShowMeasure(false)} title="Record Body Measurement" size="sm">
        <form onSubmit={saveMeasurement} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Weight (kg) *</label><input type="number" step="0.1" required className="input" value={mForm.weightKg} onChange={(e) => setMForm({ ...mForm, weightKg: e.target.value })} /></div>
            <div><label className="label">Height (cm) *</label><input type="number" step="0.1" required className="input" value={mForm.heightCm} onChange={(e) => setMForm({ ...mForm, heightCm: e.target.value })} /></div>
            <div><label className="label">Body Fat (%)</label><input type="number" step="0.1" className="input" value={mForm.bodyFatPct} onChange={(e) => setMForm({ ...mForm, bodyFatPct: e.target.value })} /></div>
            <div><label className="label">Waist (cm)</label><input type="number" step="0.1" className="input" value={mForm.waistCm} onChange={(e) => setMForm({ ...mForm, waistCm: e.target.value })} /></div>
            <div><label className="label">Chest (cm)</label><input type="number" step="0.1" className="input" value={mForm.chestCm} onChange={(e) => setMForm({ ...mForm, chestCm: e.target.value })} /></div>
            <div><label className="label">Biceps (cm)</label><input type="number" step="0.1" className="input" value={mForm.bicepsCm} onChange={(e) => setMForm({ ...mForm, bicepsCm: e.target.value })} /></div>
          </div>
          <button type="submit" className="btn-primary w-full">Save & Calculate BMI</button>
        </form>
      </Modal>

      <Modal
        open={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title={
          pForm.mode === 'RENEW'
            ? 'Renew / Extend Current Plan'
            : pForm.mode === 'CHANGE'
            ? 'Change / Upgrade Plan'
            : 'Assign Membership Plan'
        }
        size="sm"
      >
        <form onSubmit={savePlanUpdate} className="space-y-3">
          {(() => {
            const selPlan = plans.find((p) => p.id === pForm.planId);
            const isRenew = pForm.mode === 'RENEW';
            const now = new Date();
            const curEnd = latestMs?.endDate ? new Date(latestMs.endDate) : null;
            const previewStart = isRenew && curEnd && curEnd > now && latestMs?.status === 'ACTIVE' ? curEnd : now;
            const previewEnd = selPlan
              ? new Date(previewStart.getTime() + selPlan.durationDays * 86400000)
              : null;

            return (
              <>
                <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs space-y-1">
                  {isRenew ? (
                    <>
                      <p className="font-bold text-emerald-400">Extends your current plan</p>
                      <p className="text-zinc-400">
                        {curEnd && curEnd > now && latestMs?.status === 'ACTIVE'
                          ? `Starts after current expiry (${formatDate(curEnd)}) so no days are lost.`
                          : 'Current plan is expired — starts today.'}
                      </p>
                    </>
                  ) : pForm.mode === 'CHANGE' ? (
                    <>
                      <p className="font-bold text-amber-400">Replaces current active plan</p>
                      <p className="text-zinc-400">
                        Previous plan ({latestMs?.plan?.name || 'None'}) will be marked <strong>UPGRADED</strong> and the new plan starts today.
                      </p>
                    </>
                  ) : (
                    <p className="font-bold text-sky-400">Assigns a new membership plan starting today.</p>
                  )}
                  {previewEnd && (
                    <p className="text-zinc-200 pt-1">
                      Period: <strong>{formatDate(previewStart)}</strong> → <strong>{formatDate(previewEnd)}</strong>
                    </p>
                  )}
                </div>

                <div>
                  <label className="label">Membership Plan *</label>
                  <select
                    required
                    disabled={isRenew && Boolean(latestMs?.planId)}
                    className="input disabled:opacity-70"
                    value={pForm.planId}
                    onChange={(e) => {
                      const sel = plans.find((p) => p.id === e.target.value);
                      setPForm({ ...pForm, planId: e.target.value, amountPaid: sel ? String(sel.price) : pForm.amountPaid });
                    }}
                  >
                    <option value="">Select plan...</option>
                    {plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {formatINR(p.price)} ({p.durationDays} days)
                      </option>
                    ))}
                  </select>
                </div>
              </>
            );
          })()}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount Paid (₹)</label>
              <input type="number" min="0" className="input" value={pForm.amountPaid} onChange={(e) => setPForm({ ...pForm, amountPaid: e.target.value })} />
            </div>
            <div>
              <label className="label">Payment Method</label>
              <select className="input" value={pForm.paymentMethod} onChange={(e) => setPForm({ ...pForm, paymentMethod: e.target.value })}>
                <option value="UPI">UPI</option>
                <option value="CASH">Cash</option>
                <option value="CARD">Card</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
                <option value="ONLINE">Online</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Notes (Optional)</label>
            <input className="input" placeholder="e.g. Upgraded at front desk" value={pForm.notes} onChange={(e) => setPForm({ ...pForm, notes: e.target.value })} />
          </div>
          <button type="submit" disabled={planSaving} className="btn-primary w-full">
            {planSaving ? 'Updating...' : 'Save Plan Update'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
