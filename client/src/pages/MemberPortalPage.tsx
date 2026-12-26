import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Dumbbell, Utensils, Droplets, Gift, CalendarDays, Printer } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../api/client';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState } from '../components/ui';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export function MemberPortalPage() {
  const { toast } = useToast();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { setData(await api('/api/portal/me')); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const addWater = async (liters: number) => {
    await api('/api/diets/water', { method: 'POST', body: JSON.stringify({ memberId: data.member.id, liters }) });
    toast(`Logged +${liters}L water intake!`, 'success'); load();
  };

  const bookClass = async (classId: string) => {
    try {
      const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      const res = await api<any>(`/api/classes/${classId}/book`, { method: 'POST', body: JSON.stringify({ memberId: data.member.id, classDate: tomorrow }) });
      toast(res.waitlisted ? 'Added to waitlist!' : 'Class booked for tomorrow!', 'success'); load();
    } catch (err: any) { toast(err.message, 'error'); }
  };

  if (loading || !data) return <LoadingState text="Loading your personal fitness portal..." />;

  const { member, announcements, availableClasses } = data;
  const activeMs = member.memberships?.[0];
  const coach = member.trainerAssignments?.[0]?.trainer;
  const workout = member.workoutPlans?.[0];
  const diet = member.dietPlans?.[0];

  return (
    <div className="space-y-6">
      {/* Hero QR Pass */}
      <div className="rounded-3xl p-6 bg-gradient-to-br from-[#16161c] via-[#1f0e11] to-[#09090b] border border-zinc-800 text-white flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 text-center md:text-left">
          <Badge label={member.status} />
          <h1 className="text-3xl font-black tracking-tight">Welcome, {member.fullName}!</h1>
          <p className="text-sm text-zinc-400">
            Member ID: <strong className="text-red-400 font-mono">{member.memberCode}</strong> • {member.branch?.name}
          </p>
          <p className="text-sm text-zinc-300">
            Plan: <strong>{activeMs?.plan?.name || 'None'}</strong> {activeMs && `• Valid till ${formatDate(activeMs.endDate)}`}
          </p>
          <p className="text-xs text-zinc-400">Assigned Coach: <strong className="text-white">{coach?.fullName || 'Unassigned'}</strong></p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
            <button onClick={() => addWater(0.5)} className="btn-secondary !text-xs"><Droplets className="w-3.5 h-3.5 text-cyan-400" /> +0.5L Water</button>
            <button onClick={() => window.print()} className="btn-primary !text-xs"><Printer className="w-3.5 h-3.5" /> Print Pass</button>
          </div>
        </div>
        <div className="p-3 bg-white rounded-2xl shadow-xl shrink-0 text-center">
          <QRCodeSVG value={member.qrToken} size={130} />
          <p className="text-[10px] font-mono font-bold text-zinc-800 mt-1.5">{member.memberCode}</p>
        </div>
      </div>

      {/* Announcements + Referrals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-bold mb-3">Gym Announcements</h3>
          <div className="space-y-2.5 text-xs">
            {announcements.length === 0 ? <p className="text-zinc-500">No announcements.</p> : announcements.map((a: any) => (
              <div key={a.id} className="p-3 rounded-xl bg-zinc-900 border border-zinc-800">
                <p className="font-bold text-red-400">{a.title}</p>
                <p className="text-zinc-300 mt-0.5">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500/10 to-transparent border-amber-500/30">
          <h3 className="font-bold flex items-center gap-2"><Gift className="w-4 h-4 text-amber-400" /> Refer & Earn</h3>
          <p className="text-3xl font-black text-amber-400 mt-2">{member.rewardPoints} <span className="text-xs font-medium text-zinc-400">pts</span></p>
          <p className="text-xs text-zinc-400 mt-1">Share code <strong className="font-mono text-white">{member.referralCode}</strong> to earn 250 pts per signup!</p>
        </div>
      </div>

      {/* Workout & Diet */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3"><Dumbbell className="w-4 h-4 text-red-500" /> My Workout Plan</h3>
          {workout ? (
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-sm">{workout.title} ({workout.difficulty})</p>
              {workout.details.slice(0, 6).map((d: any) => (
                <div key={d.id} className="flex justify-between p-2.5 rounded-xl bg-zinc-900">
                  <span><strong className="text-red-400">{d.dayOfWeek}</strong> {d.exercise?.name}</span>
                  <span className="text-zinc-400">{d.sets}×{d.reps}</span>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-zinc-500">No workout plan assigned yet.</p>}
        </div>

        <div className="card p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3"><Utensils className="w-4 h-4 text-emerald-500" /> My Diet Plan</h3>
          {diet ? (
            <div className="space-y-2 text-xs">
              <p className="font-semibold text-sm">{diet.title} — {diet.targetCalories} kcal</p>
              <p className="text-zinc-400">P: {diet.proteinGrams}g • C: {diet.carbsGrams}g • F: {diet.fatGrams}g • Water: {diet.waterLiters}L</p>
              {diet.details.map((m: any) => (
                <div key={m.id} className="flex justify-between p-2.5 rounded-xl bg-zinc-900">
                  <span><strong className="text-emerald-400">{m.mealType}</strong> {m.foodName}</span>
                  <span className="text-zinc-400">{m.calories} kcal</span>
                </div>
              ))}
            </div>
          ) : <p className="text-xs text-zinc-500">No diet plan assigned yet.</p>}
        </div>
      </div>

      {/* Body Progress Chart */}
      {member.measurements?.length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold mb-3">My Weight & BMI Journey</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={member.measurements.map((m: any) => ({ ...m, d: formatDate(m.recordedAt) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" opacity={0.35} />
                <XAxis dataKey="d" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#131317', borderColor: '#27272a', borderRadius: 12 }} />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#ef4444" strokeWidth={2.5} />
                <Line type="monotone" dataKey="bmi" name="BMI" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Book Classes & Recent Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3"><CalendarDays className="w-4 h-4 text-sky-400" /> Book Tomorrow's Group Class</h3>
          <div className="space-y-2">
            {availableClasses.map((gc: any) => (
              <div key={gc.id} className="flex items-center justify-between p-3 rounded-xl bg-zinc-900 text-xs">
                <div><p className="font-bold text-sm">{gc.name}</p><p className="text-zinc-400">{gc.startTime} • {gc.trainer?.fullName}</p></div>
                <button onClick={() => bookClass(gc.id)} className="btn-secondary !py-1 !px-3 !text-xs">Book</button>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h3 className="font-bold mb-3">My Attendance & Payments</h3>
          <div className="space-y-2 text-xs">
            {member.payments.slice(0, 4).map((p: any) => (
              <div key={p.id} className="flex justify-between p-2.5 rounded-xl bg-zinc-900">
                <span>{p.receiptNumber} • {formatDate(p.paidAt)}</span>
                <span className="font-bold text-emerald-400">{formatINR(p.amount)}</span>
              </div>
            ))}
            {member.attendance.slice(0, 3).map((a: any) => (
              <div key={a.id} className="flex justify-between p-2.5 rounded-xl bg-zinc-900/60 text-zinc-400">
                <span>Check-in: {formatDateTime(a.checkInTime)}</span>
                <span>{a.durationMins ? `${a.durationMins} min` : 'Active'}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
