import React, { useEffect, useState } from 'react';
import { QrCode, LogOut, UserCheck, ShieldAlert, Clock, Loader2, RefreshCw, Maximize2, Printer, Copy } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader, StatCard, Tabs } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function AttendancePage() {
  const { hasPermission } = useAuth();
  const { toast } = useToast();
  const [scope, setScope] = useState('today');
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [identifier, setIdentifier] = useState('');
  const [method, setMethod] = useState('QR');
  const [submitting, setSubmitting] = useState(false);
  const [members, setMembers] = useState<any[]>([]);
  const [deskQr, setDeskQr] = useState<{ token: string; updatedAt?: string } | null>(null);
  const [rotating, setRotating] = useState(false);
  const [showPoster, setShowPoster] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [att, mem, dq] = await Promise.all([
        api(`/api/attendance?scope=${scope}`),
        api(`/api/members?limit=200`),
        api(`/api/attendance/desk-qr`).catch(() => null),
      ]);
      setData(att);
      setMembers(mem.items || []);
      if (dq?.token) setDeskQr(dq);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [scope]);

  const deskQrUrl = deskQr?.token
    ? `${window.location.origin}/portal?desk=${encodeURIComponent(deskQr.token)}`
    : `${window.location.origin}/portal`;

  const rotateDeskQr = async () => {
    setRotating(true);
    try {
      const res = await api<any>('/api/attendance/desk-qr/rotate', { method: 'POST' });
      setDeskQr({ token: res.token, updatedAt: res.updatedAt });
      toast(res.message || 'Desk QR rotated!', 'success');
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setRotating(false);
    }
  };

  const copyDeskLink = async () => {
    try {
      await navigator.clipboard.writeText(deskQrUrl);
      toast('Desk QR link copied!', 'success');
    } catch {
      toast('Could not copy link.', 'error');
    }
  };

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
        subtitle="Members scan the Gym Desk QR with their phone to Check In / Check Out, or scan a Member Pass below."
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Today's Check-Ins" value={data?.stats.todayTotal ?? 0} icon={UserCheck} accent="emerald" />
        <StatCard title="Currently Inside Gym" value={data?.stats.activeNow ?? 0} icon={QrCode} accent="sky" />
        <StatCard title="Entry Denied Today" value={data?.stats.deniedToday ?? 0} icon={ShieldAlert} accent="red" />
        <StatCard title="Late-Hour Visits (MTD)" value={data?.stats.lateCount ?? 0} subtitle="After 9:00 PM" icon={Clock} accent="amber" />
      </div>

      {/* Live Scanner Bar + Gym Desk QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <div className="lg:col-span-3 card p-5 border-red-500/30 bg-gradient-to-r from-red-950/20 to-transparent flex flex-col justify-center gap-3">
          <div>
            <h3 className="text-sm font-bold">Reception Desk Manual / Member Pass Check-In</h3>
            <p className="text-xs text-zinc-400">Scan a member&apos;s personal QR pass or pick a Member ID to toggle Check-In / Check-Out.</p>
          </div>
          <form onSubmit={handleCheckIn} className="flex flex-col md:flex-row gap-3 items-stretch md:items-end">
            <div className="flex-1">
              <label className="label">Scan Member QR Token / Enter Code or Phone</label>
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

        <div className="card p-4 flex flex-col items-center justify-center text-center gap-2.5 border-red-500/30">
          <div className="bg-white p-2.5 rounded-xl shadow">
            <QRCodeSVG value={deskQrUrl} size={110} level="M" />
          </div>
          <div>
            <p className="text-xs font-bold">Gym Desk QR (For Members)</p>
            <p className="text-[10px] text-zinc-400">Scan to auto Check-In / Check-Out</p>
            {deskQr?.token && (
              <p className="text-[10px] font-mono text-red-400 mt-0.5">{deskQr.token}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <button type="button" onClick={() => setShowPoster(true)} className="btn-secondary !py-1 !px-2 !text-[10px]">
              <Maximize2 className="w-3 h-3" /> Display
            </button>
            <button type="button" onClick={copyDeskLink} className="btn-secondary !py-1 !px-2 !text-[10px]">
              <Copy className="w-3 h-3" /> Link
            </button>
            {hasPermission('attendance.write') && (
              <button type="button" onClick={rotateDeskQr} disabled={rotating} className="btn-ghost !py-1 !px-2 !text-[10px]" title="Regenerate QR Token">
                <RefreshCw className={`w-3 h-3 ${rotating ? 'animate-spin' : ''}`} /> Rotate
              </button>
            )}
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

      {/* Printable / Enlarged Desk QR Stand Modal */}
      <Modal open={showPoster} onClose={() => setShowPoster(false)} title="Gym Desk QR Stand" size="sm">
        <div className="flex flex-col items-center text-center space-y-4 py-4">
          <div>
            <p className="text-xl font-black tracking-tight">IRON<span className="text-red-500">PULSE</span></p>
            <p className="text-xs text-zinc-400 mt-1">Scan with your phone camera to Check In or Check Out</p>
          </div>
          <div className="bg-white p-5 rounded-3xl shadow-xl">
            <QRCodeSVG value={deskQrUrl} size={230} level="H" />
          </div>
          {deskQr?.token && (
            <p className="text-xs font-mono text-zinc-400">Desk Code: <strong className="text-red-400">{deskQr.token}</strong></p>
          )}
          <button type="button" onClick={() => window.print()} className="no-print btn-primary w-full">
            <Printer className="w-4 h-4" /> Print Desk Stand QR
          </button>
        </div>
      </Modal>
    </div>
  );
}
