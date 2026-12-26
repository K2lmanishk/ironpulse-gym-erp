import React, { useEffect, useState } from 'react';
import { Bell, Send, Sparkles, MessageSquare, Gift, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal, PageHeader, Tabs } from '../components/ui';
import { formatDateTime } from '../utils/format';

export function NotificationsPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState('alerts');
  const [loading, setLoading] = useState(true);
  const [showSend, setShowSend] = useState(false);
  const [nForm, setNForm] = useState({ title: '', message: '', type: 'ANNOUNCEMENT', channel: 'IN_APP', priority: 'NORMAL' });

  const load = async () => {
    setLoading(true);
    try { setData(await api('/api/engagement/overview')); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const runReminders = async () => {
    try {
      const res = await api<any>('/api/engagement/run-reminders', { method: 'POST' });
      toast(`Auto-dispatched ${res.generated} reminders (${res.expiringFound} expiries, ${res.duesFound} dues)!`, 'success');
      load();
    } catch (err: any) { toast(err.message, 'error'); }
  };

  const sendNotif = async (e: React.FormEvent) => {
    e.preventDefault();
    await api('/api/engagement/notifications', { method: 'POST', body: JSON.stringify(nForm) });
    toast('Notification / Announcement sent!', 'success'); setShowSend(false); load();
  };

  const resolveFeedback = async (id: string) => {
    await api(`/api/engagement/feedback/${id}`, { method: 'PATCH', body: JSON.stringify({ status: 'RESOLVED', resolution: 'Addressed by management' }) });
    toast('Feedback marked resolved.', 'success'); load();
  };

  if (loading || !data) return <LoadingState />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications, Reminders & Feedback"
        subtitle="Expiry & due reminders, WhatsApp/SMS/Email templates, announcements, complaints & referral rewards."
        actions={
          <>
            <button onClick={runReminders} className="btn-secondary"><Sparkles className="w-4 h-4 text-amber-400" /> Run Auto-Reminders</button>
            <button onClick={() => setShowSend(true)} className="btn-primary"><Send className="w-4 h-4" /> New Announcement</button>
          </>
        }
      />

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { id: 'alerts', label: 'Alerts & Log', count: data.notifications.length },
          { id: 'templates', label: 'Message Templates', count: data.templates.length },
          { id: 'feedback', label: 'Feedback & Complaints', count: data.feedback.length },
          { id: 'referrals', label: 'Referral Leaderboard', count: data.topReferrers.length },
        ]}
      />

      {tab === 'alerts' && (
        <div className="space-y-3">
          {data.notifications.map((n: any) => (
            <div key={n.id} className="card p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-red-500/15 flex items-center justify-center shrink-0"><Bell className="w-4 h-4 text-red-500" /></div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-sm">{n.title}</p>
                    <Badge label={n.type} className="!text-[10px]" />
                    <Badge label={n.channel} className="!text-[10px]" />
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{n.message}</p>
                </div>
              </div>
              <span className="text-[11px] text-zinc-500 shrink-0">{formatDateTime(n.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.templates.map((t: any) => (
            <div key={t.id} className="card p-5 space-y-2">
              <div className="flex justify-between"><h3 className="font-bold">{t.name}</h3><Badge label={t.channel} /></div>
              <p className="text-xs font-mono text-zinc-500">{t.code}</p>
              <p className="text-xs text-zinc-300 bg-zinc-900 p-3 rounded-xl border border-zinc-800">{t.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'feedback' && (
        <div className="space-y-3">
          {data.feedback.map((f: any) => (
            <div key={f.id} className="card p-4 flex items-start justify-between gap-4">
              <div className="flex gap-3">
                <MessageSquare className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                <div>
                  <div className="flex items-center gap-2"><p className="font-bold text-sm">{f.subject}</p><Badge label={f.type} className="!text-[10px]" /><Badge label={f.status} className="!text-[10px]" /></div>
                  <p className="text-xs text-zinc-400 mt-1">{f.message}</p>
                  <p className="text-[11px] text-zinc-500 mt-1">By {f.memberName} • Category: {f.category} {f.rating ? `• ⭐ ${f.rating}/5` : ''}</p>
                </div>
              </div>
              {f.status !== 'RESOLVED' && (
                <button onClick={() => resolveFeedback(f.id)} className="btn-secondary !py-1 !px-3 !text-xs shrink-0"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Resolve</button>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === 'referrals' && (
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead><tr><th className="th">Member</th><th className="th">Referral Code</th><th className="th">Friends Referred</th><th className="th">Reward Points</th></tr></thead>
            <tbody>
              {data.topReferrers.map((r: any) => (
                <tr key={r.id}>
                  <td className="td font-semibold">{r.fullName} <span className="text-xs text-zinc-500 font-mono">({r.memberCode})</span></td>
                  <td className="td font-mono text-red-400 font-bold">{r.referralCode}</td>
                  <td className="td">{r._count?.referrals || 0}</td>
                  <td className="td font-bold text-amber-400 inline-flex items-center gap-1"><Gift className="w-4 h-4" /> {r.rewardPoints} pts</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={showSend} onClose={() => setShowSend(false)} title="Send Announcement / Notification" size="sm">
        <form onSubmit={sendNotif} className="space-y-3">
          <div><label className="label">Title *</label><input required className="input" value={nForm.title} onChange={(e) => setNForm({ ...nForm, title: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Type</label><select className="input" value={nForm.type} onChange={(e) => setNForm({ ...nForm, type: e.target.value })}><option>ANNOUNCEMENT</option><option>EXPIRY</option><option>PAYMENT_DUE</option><option>BIRTHDAY</option><option>GENERAL</option></select></div>
            <div><label className="label">Channel</label><select className="input" value={nForm.channel} onChange={(e) => setNForm({ ...nForm, channel: e.target.value })}><option>IN_APP</option><option>WHATSAPP</option><option>SMS</option><option>EMAIL</option></select></div>
          </div>
          <div><label className="label">Message *</label><textarea required rows={3} className="input" value={nForm.message} onChange={(e) => setNForm({ ...nForm, message: e.target.value })} /></div>
          <button type="submit" className="btn-primary w-full">Dispatch Notification</button>
        </form>
      </Modal>
    </div>
  );
}
