import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  QrCode,
  Activity,
  IndianRupee,
  Clock,
  RefreshCw,
  Plus,
  Pencil,
  CreditCard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader, StatCard } from '../components/ui';
import { daysUntil, formatDate, formatINR } from '../utils/format';

const PIE_COLORS = ['#ef4444', '#f97316', '#eab308', '#10b981', '#0ea5e9', '#a855f7'];

export function DashboardPage() {
  const { activeBranchId, hasPermission } = useAuth();
  const { theme } = useTheme();
  const { toast } = useToast();
  const isDark = theme === 'dark';
  const chartGridColor = isDark ? '#27272a' : '#e2e8f0';
  const chartAxisColor = isDark ? '#71717a' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#111117' : '#ffffff',
    borderColor: isDark ? '#27272a' : '#e2e8f0',
    borderRadius: 12,
    color: isDark ? '#f4f4f5' : '#0f172a',
    boxShadow: '0 10px 30px -10px rgba(0,0,0,0.35)',
  };
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [savingPlan, setSavingPlan] = useState(false);
  const [planForm, setPlanForm] = useState({ name: '', durationDays: '30', price: '', description: '', isActive: true });

  const load = async () => {
    setLoading(true);
    try {
      const [res, planList] = await Promise.all([
        api(`/api/dashboard/summary?branchId=${activeBranchId}`),
        api<any[]>('/api/dashboard/plans').catch(() => []),
      ]);
      setData(res);
      setPlans(planList || []);
    } finally {
      setLoading(false);
    }
  };

  const openAddPlan = () => {
    setEditingPlan(null);
    setPlanForm({ name: '', durationDays: '30', price: '', description: '', isActive: true });
    setShowPlanModal(true);
  };

  const openEditPlan = (plan: any) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name || '',
      durationDays: String(plan.durationDays ?? 30),
      price: String(plan.price ?? 0),
      description: plan.description || '',
      isActive: plan.isActive !== false,
    });
    setShowPlanModal(true);
  };

  const savePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPlan(true);
    try {
      const payload = {
        name: planForm.name,
        durationDays: Number(planForm.durationDays),
        price: Number(planForm.price),
        description: planForm.description || null,
        isActive: planForm.isActive,
      };
      if (editingPlan) {
        await api(`/api/dashboard/plans/${editingPlan.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast('Subscription plan updated!', 'success');
      } else {
        await api('/api/dashboard/plans', { method: 'POST', body: JSON.stringify(payload) });
        toast('Subscription plan added!', 'success');
      }
      setShowPlanModal(false);
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setSavingPlan(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeBranchId]);

  if (loading || !data) return <LoadingState text="Loading real-time gym analytics..." />;

  const { kpis, revenueChart, growthChart, attendanceChart, planDistribution, recentTransactions, upcomingExpirations } = data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Command Dashboard"
        subtitle="Real-time overview of memberships, live floor occupancy, revenue, expenses & trainer performance."
        actions={
          <>
            {hasPermission('members.read') && (
              <button onClick={() => navigate('/members')} className="btn-primary">
                <Users className="w-4 h-4" /> Manage Members
              </button>
            )}
            {hasPermission('attendance.write') && (
              <button onClick={() => navigate('/attendance')} className="btn-secondary">
                <QrCode className="w-4 h-4 text-red-500" /> QR Check-In
              </button>
            )}
            <button onClick={load} className="btn-ghost" title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </button>
          </>
        }
      />

      {/* Row 1: Core Member & Floor KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Members" value={kpis.totalMembers} subtitle={`${kpis.newRegistrations} new this month`} icon={Users} accent="sky" />
        <StatCard title="Active Members" value={kpis.activeMembers} subtitle={`${kpis.frozenMembers} frozen • ${kpis.inactiveMembers} inactive`} icon={UserCheck} accent="emerald" />
        <StatCard title="Expired Memberships" value={kpis.expiredMembers} subtitle={`${kpis.monthlyRenewals} renewed this month`} icon={UserX} accent="red" />
        <StatCard title="Today's Attendance" value={kpis.todayAttendance} subtitle={`${kpis.currentlyInside} currently inside the gym`} icon={Activity} accent="purple" />
      </div>

      {/* Row 2: Financials */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard title="Monthly Revenue" value={formatINR(kpis.monthlyRevenue)} subtitle="Memberships & renewals" icon={IndianRupee} accent="emerald" />
        <StatCard title="Pending Payments" value={formatINR(kpis.pendingPayments)} subtitle="Installments & dues" icon={Clock} accent="amber" />
      </div>

      {/* Gym Subscription Plans */}
      <div className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-red-500" /> Gym Subscription Plans
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400">Create, edit pricing, duration, and status of membership plans</p>
          </div>
          {hasPermission('members.write') && (
            <button onClick={openAddPlan} className="btn-primary !py-1.5 !px-3 !text-xs">
              <Plus className="w-3.5 h-3.5" /> Add Plan
            </button>
          )}
        </div>
        {plans.length === 0 ? (
          <p className="text-xs text-zinc-500">No subscription plans configured yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="p-4 rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/60 hover:border-red-500/35 hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-sm truncate text-slate-900 dark:text-white">{plan.name}</p>
                    <Badge label={plan.isActive ? 'ACTIVE' : 'INACTIVE'} className="!text-[9px] shrink-0" />
                  </div>
                  <p className="text-2xl font-extrabold text-red-500 mt-1">{formatINR(plan.price)}</p>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{plan.durationDays} days</p>
                  {plan.description && (
                    <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-1 line-clamp-2">{plan.description}</p>
                  )}
                </div>
                {hasPermission('members.write') && (
                  <button
                    onClick={() => openEditPlan(plan)}
                    className="btn-secondary !py-1 !px-2.5 !text-xs w-full"
                  >
                    <Pencil className="w-3 h-3" /> Edit Plan
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Revenue Trend (6 Months)</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Monthly membership & renewal collections</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueChart}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} opacity={0.5} />
                <XAxis dataKey="month" stroke={chartAxisColor} fontSize={12} />
                <YAxis stroke={chartAxisColor} fontSize={12} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  formatter={(v: any) => formatINR(Number(v))}
                />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-base mb-1">Active Plan Mix</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">Distribution across active subscriptions</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={planDistribution} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={52} outerRadius={84} paddingAngle={3}>
                  {planDistribution.map((_: any, i: number) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card p-5">
          <h3 className="font-bold text-base mb-1">14-Day Attendance Analytics</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">QR code scans vs manual desk check-ins</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attendanceChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} opacity={0.5} />
                <XAxis dataKey="date" stroke={chartAxisColor} fontSize={10} />
                <YAxis stroke={chartAxisColor} fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="qr" name="QR Check-in" stackId="a" fill="#ef4444" radius={[0, 0, 0, 0]} />
                <Bar dataKey="manual" name="Manual" stackId="a" fill="#52525b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-base mb-1">Membership Growth Trend</h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mb-4">Cumulative members & monthly new signups</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={growthChart}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartGridColor} opacity={0.5} />
                <XAxis dataKey="month" stroke={chartAxisColor} fontSize={12} />
                <YAxis stroke={chartAxisColor} fontSize={12} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend />
                <Bar dataKey="totalMembers" name="Total Members" fill="#dc2626" radius={[6, 6, 0, 0]} />
                <Bar dataKey="newMembers" name="New Signups" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables: Recent Transactions & Upcoming Expirations */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <h3 className="font-bold text-sm">Recent Transactions</h3>
            <button onClick={() => navigate('/members')} className="text-xs text-red-500 hover:underline font-medium">
              Members
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
            {recentTransactions.map((tx: any) => (
              <div key={tx.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate text-slate-900 dark:text-white">{tx.member?.fullName}</p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-500">
                    {tx.paymentMethod} • {formatDate(tx.paidAt)}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-emerald-500">{formatINR(tx.amount)}</p>
                  <Badge label={tx.status} className="mt-0.5 !text-[9px]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <h3 className="font-bold text-sm">Upcoming Expirations (14d)</h3>
            <button onClick={() => navigate('/members')} className="text-xs text-red-500 hover:underline font-medium">
              View Members
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
            {upcomingExpirations.length === 0 ? (
              <p className="p-5 text-xs text-zinc-500 text-center">No memberships expiring in the next 14 days.</p>
            ) : (
              upcomingExpirations.map((ms: any) => (
                <div key={ms.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/80 dark:hover:bg-zinc-900/50 transition-colors">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate text-slate-900 dark:text-white">{ms.member?.fullName}</p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-500">{ms.plan?.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-amber-500">{daysUntil(ms.endDate)} days left</p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-500">{formatDate(ms.endDate)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <Modal
        open={showPlanModal}
        onClose={() => setShowPlanModal(false)}
        title={editingPlan ? 'Edit Subscription Plan' : 'Add Subscription Plan'}
        size="sm"
      >
        <form onSubmit={savePlan} className="space-y-3">
          <div>
            <label className="label">Plan Name *</label>
            <input required className="input" placeholder="e.g. Quarterly Pro" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Duration (Days) *</label>
              <input type="number" min="1" required className="input" value={planForm.durationDays} onChange={(e) => setPlanForm({ ...planForm, durationDays: e.target.value })} />
            </div>
            <div>
              <label className="label">Price (₹) *</label>
              <input type="number" min="0" step="0.01" required className="input" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">Description (Optional)</label>
            <input className="input" placeholder="Short summary of what's included" value={planForm.description} onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer pt-1">
            <input
              type="checkbox"
              className="w-4 h-4 accent-red-600"
              checked={planForm.isActive}
              onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
            />
            Active (available for members)
          </label>
          <button type="submit" disabled={savingPlan} className="btn-primary w-full">
            {savingPlan ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
