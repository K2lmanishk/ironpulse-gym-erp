import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  AlertTriangle,
  UserPlus,
  QrCode,
  Activity,
  IndianRupee,
  Clock,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  Wrench,
  Package,
  CalendarDays,
  Star,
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
import { Badge, LoadingState, PageHeader, StatCard } from '../components/ui';
import { daysUntil, formatDate, formatINR } from '../utils/format';

const PIE_COLORS = ['#ef4444', '#f97316', '#eab308', '#10b981', '#0ea5e9', '#a855f7'];

export function DashboardPage() {
  const { activeBranchId, hasPermission } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api(`/api/dashboard/summary?branchId=${activeBranchId}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeBranchId]);

  if (loading || !data) return <LoadingState text="Loading real-time gym analytics..." />;

  const { kpis, revenueChart, growthChart, attendanceChart, planDistribution, trainerPerformance, recentTransactions, upcomingExpirations } = data;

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
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Monthly Revenue" value={formatINR(kpis.monthlyRevenue)} subtitle="Memberships + PT + Retail" icon={IndianRupee} accent="emerald" />
        <StatCard title="Pending Payments" value={formatINR(kpis.pendingPayments)} subtitle="Installments & dues" icon={Clock} accent="amber" />
        <StatCard title="Monthly Expenses" value={formatINR(kpis.monthlyExpenses)} subtitle="Rent, utilities, ops & payroll" icon={TrendingDown} accent="red" />
        <StatCard
          title="Net Profit (MTD)"
          value={formatINR(kpis.netProfit)}
          subtitle={kpis.netProfit >= 0 ? 'Operating surplus' : 'Operating deficit'}
          icon={TrendingUp}
          accent={kpis.netProfit >= 0 ? 'emerald' : 'red'}
        />
      </div>

      {/* Actionable Operational Alerts Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Low Stock Alerts', value: kpis.lowStockCount, icon: Package, to: '/notifications', color: 'text-amber-500' },
          { label: 'Equipment Attention', value: kpis.dueMaintenanceCount, icon: Wrench, to: '/notifications', color: 'text-red-500' },
          { label: 'Pending Leave Req.', value: kpis.pendingLeavesCount, icon: CalendarDays, to: '/notifications', color: 'text-sky-500' },
          { label: 'Open Feedback', value: kpis.openFeedbackCount, icon: AlertTriangle, to: '/notifications', color: 'text-purple-500' },
        ].map((item) => (
          <button
            key={item.label}
            onClick={() => navigate(item.to)}
            className="card px-4 py-3 flex items-center justify-between hover:border-red-500/40 transition text-left"
          >
            <div className="flex items-center gap-2.5">
              <item.icon className={`w-4 h-4 ${item.color}`} />
              <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">{item.label}</span>
            </div>
            <span className={`text-sm font-bold ${item.value > 0 ? item.color : 'text-zinc-500'}`}>{item.value}</span>
          </button>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-base">Revenue vs Expenses (6 Months)</h3>
              <p className="text-xs text-slate-500 dark:text-zinc-400">Cashflow including membership, PT & supplement sales</p>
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
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12, color: '#fff' }}
                  formatter={(v: any) => formatINR(Number(v))}
                />
                <Legend />
                <Area type="monotone" dataKey="revenue" name="Revenue" stroke="#10b981" strokeWidth={2.5} fill="url(#revGrad)" />
                <Area type="monotone" dataKey="expenses" name="Expenses" stroke="#ef4444" strokeWidth={2} fill="url(#expGrad)" />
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
                <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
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
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                <XAxis dataKey="date" stroke="#71717a" fontSize={10} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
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
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                <XAxis dataKey="month" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
                <Legend />
                <Bar dataKey="totalMembers" name="Total Members" fill="#dc2626" radius={[6, 6, 0, 0]} />
                <Bar dataKey="newMembers" name="New Signups" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Tables: Recent Transactions, Upcoming Expirations & Trainer Leaderboard */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <h3 className="font-bold text-sm">Recent Transactions</h3>
            <button onClick={() => navigate('/members')} className="text-xs text-red-500 hover:underline font-medium">
              Members
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
            {recentTransactions.map((tx: any) => (
              <div key={tx.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{tx.member?.fullName}</p>
                  <p className="text-[11px] text-zinc-500">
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
                <div key={ms.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{ms.member?.fullName}</p>
                    <p className="text-[11px] text-zinc-500">{ms.plan?.name}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-amber-500">{daysUntil(ms.endDate)} days left</p>
                    <p className="text-[11px] text-zinc-500">{formatDate(ms.endDate)}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-zinc-800 flex items-center justify-between">
            <h3 className="font-bold text-sm">Trainer Performance</h3>
            <button onClick={() => navigate('/attendance')} className="text-xs text-red-500 hover:underline font-medium">
              Attendance
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/60">
            {trainerPerformance.map((tr: any) => (
              <div key={tr.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{tr.name}</p>
                  <p className="text-[11px] text-zinc-500 truncate">
                    {tr.assignedMembers} members • {tr.completedSessions} PT done
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs font-bold text-emerald-500">{formatINR(tr.revenueGenerated)}</p>
                  <p className="text-[11px] text-amber-400 inline-flex items-center gap-0.5">
                    <Star className="w-3 h-3 fill-amber-400" /> {tr.rating}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
