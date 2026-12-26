import React, { useEffect, useState } from 'react';
import { QrCode, LogOut, UserCheck, ShieldAlert, Clock, Loader2 } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, PageHeader, StatCard, Tabs } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function AttendancePage() {
  const { activeBranchId } = useAuth();
  const { toast } = useToast();
  const [scope, setScope] = useState('today');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [method, setMethod] = useState('QR');
  const [submitting, setSubmitting] = useState(false);
  const [members, setMembers] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [att, mem] = await Promise.all([
        api(`/api/attendance?scope=${scope}&branchId=${activeBranchId}`),
        api(`/api/members?limit=200&branchId=${activeBranchId}`),
      ]);
      setData(att);
      setMembers(mem.items || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [scope, activeBranchId]);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setSubmitting(true);
    try {
      const res = await api<any>('/api/attendance/check-in', {
        method: 'POST',
        body: JSON.stringify({ identifier: identifier.trim(), method }),
      });
      toast(res.message, 'success');
      setIdentifier('');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
      load();
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheckOut = async (id: string) => {
    try {
      const res = await api<any>(`/api/attendance/${id}/check-out`, { method: 'POST' });
      toast(res.message, 'success');
      load();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Attendance & QR Access Control"
        subtitle="Scan member QR token or enter Member ID — prevents duplicates & blocks expired/frozen memberships automatically."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Check-Ins" value={data?.stats.todayTotal ?? 0} icon={UserCheck} accent="emerald" />
        <StatCard title="Currently Inside Gym" value={data?.stats.activeNow ?? 0} icon={QrCode} accent="sky" />
        <StatCard title="Entry Denied Today" value={data?.stats.deniedToday ?? 0} icon={ShieldAlert} accent="red" />
        <StatCard title="Late-Hour Visits (MTD)" value={data?.stats.lateCount ?? 0} subtitle="After 9:00 PM" icon={Clock} accent="amber" />
      </div>

      {/* Live Scanner Bar + Gym Owner QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 card p-5 border-red-500/30 bg-gradient-to-r from-red-950/20 to-transparent flex flex-col justify-center">
          <form onSubmit={handleCheckIn} className="flex flex-col md:flex-row gap-3 items-stretch md:items-end">
            <div className="flex-1">
              <label className="label">Scan QR Token / Enter Member Code or Phone</label>
              <input
                list="member-codes"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="input !py-2.5 font-mono"
                placeholder="e.g. IP-2026-0001 or IPQR-..."
                autoFocus
              />
              <datalist id="member-codes">
                {members.map((m) => (
                  <option key={m.id} value={m.memberCode}>{m.fullName} ({m.status})</option>
                ))}
              </datalist>
            </div>
            <div className="w-full md:w-40">
              <label className="label">Method</label>
              <select className="input !py-2.5" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="QR">QR Scanner</option>
                <option value="MANUAL">Manual Desk</option>
                <option value="BIOMETRIC">Biometric Gate</option>
              </select>
            </div>
            <button type="submit" disabled={submitting} className="btn-primary !py-2.5 px-6">
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
              Check In / Out
            </button>
          </form>
        </div>

        <div className="card p-4 flex flex-col items-center justify-center text-center gap-2 border-red-500/20">
          <div className="bg-white p-2 rounded-xl">
            <QRCodeSVG
              value={`${window.location.origin}/attendance`}
              size={92}
              level="M"
            />
          </div>
          <div>
            <p className="text-xs font-bold">Gym Desk QR</p>
            <p className="text-[10px] text-zinc-400">Scan for Check-In / Check-Out</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 card p-5">
          <Tabs
            active={scope}
            onChange={setScope}
            tabs={[
              { id: 'today', label: "Today's Log" },
              { id: 'active', label: 'Currently Inside' },
              { id: 'month', label: 'This Month' },
              { id: 'late', label: 'Late-Hour' },
            ]}
          />
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className="th">Member</th><th className="th">Entry</th><th className="th">Exit</th><th className="th">Duration</th><th className="th">Method</th><th className="th">Status</th><th className="th text-right">Action</th></tr></thead>
              <tbody>
                {(data?.items || []).map((a: any) => (
                  <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-zinc-800/40">
                    <td className="td">
                      <p className="font-semibold text-sm">{a.member?.fullName}</p>
                      <p className="text-[11px] font-mono text-zinc-500">{a.member?.memberCode}</p>
                    </td>
                    <td className="td text-xs">{formatDateTime(a.checkInTime)}</td>
                    <td className="td text-xs">{a.checkOutTime ? formatDateTime(a.checkOutTime) : <span className="text-emerald-400 font-semibold">Active</span>}</td>
                    <td className="td text-xs">{a.durationMins ? `${a.durationMins}m` : '—'}</td>
                    <td className="td text-xs">{a.method}</td>
                    <td className="td"><Badge label={a.status} /></td>
                    <td className="td text-right">
                      {!a.checkOutTime && a.status === 'ALLOWED' && (
                        <button onClick={() => handleCheckOut(a.id)} className="btn-secondary !py-1 !px-2.5 !text-xs">
                          <LogOut className="w-3.5 h-3.5" /> Out
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5 h-fit">
          <h3 className="font-bold text-base mb-1">Peak Hours (14 Days)</h3>
          <p className="text-xs text-zinc-400 mb-4">Hourly check-in volume distribution</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.peakHours || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                <XAxis dataKey="hour" stroke="#71717a" fontSize={10} interval={2} />
                <YAxis stroke="#71717a" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
                <Bar dataKey="count" name="Visits" fill="#ef4444" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
