import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import jsQR from 'jsqr';
import {
  Camera,
  CheckCircle2,
  Gift,
  Image as ImageIcon,
  Loader2,
  LogIn,
  LogOut,
  MessageSquare,
  Printer,
  QrCode,
  Utensils,
  XCircle,
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { api } from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { Badge, LoadingState, Modal } from '../components/ui';
import { formatDate, formatDateTime, formatINR } from '../utils/format';

export function MemberPortalPage() {
  const { theme } = useTheme();
  const { toast } = useToast();
  const isDark = theme === 'dark';
  const [searchParams, setSearchParams] = useSearchParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [scanResult, setScanResult] = useState<{ ok: boolean; action?: string; message: string } | null>(null);
  const [scanning, setScanning] = useState(false);

  const [showScanner, setShowScanner] = useState(false);
  const [manualDeskToken, setManualDeskToken] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const scanBusyRef = useRef<boolean>(false);
  const handledDeskRef = useRef<string | null>(null);

  const [showFeedback, setShowFeedback] = useState(false);
  const [fbForm, setFbForm] = useState({ type: 'FEEDBACK', category: 'FACILITY', rating: 5, subject: '', message: '' });

  const load = async () => {
    setLoading(true);
    try {
      setData(await api('/api/portal/me'));
    } catch (err: any) {
      toast(err.message || 'Failed to load member portal', 'error');
    } finally {
      setLoading(false);
    }
  };

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const performDeskScan = async (deskToken: string) => {
    if (!deskToken.trim() || scanning) return;
    setScanning(true);
    setScanResult(null);
    try {
      const res = await api<any>('/api/portal/desk-scan', {
        method: 'POST',
        body: JSON.stringify({ deskToken: deskToken.trim() }),
      });
      setScanResult({ ok: true, action: res.action, message: res.message });
      toast(res.message, 'success');
      setShowScanner(false);
      stopCamera();
      setManualDeskToken('');
      await load();
    } catch (err: any) {
      setScanResult({ ok: false, message: err.message || 'Check-in/out failed.' });
      toast(err.message || 'Check-in/out failed.', 'error');
    } finally {
      setScanning(false);
    }
  };

  useEffect(() => {
    load();
    return () => stopCamera();
  }, []);

  // Automatically process ?desk=<token> when member scans the Gym Desk QR with phone camera
  useEffect(() => {
    const deskParam = searchParams.get('desk');
    if (deskParam && handledDeskRef.current !== deskParam) {
      handledDeskRef.current = deskParam;
      const next = new URLSearchParams(searchParams);
      next.delete('desk');
      setSearchParams(next, { replace: true });
      performDeskScan(deskParam);
    }
  }, [searchParams]);

  const startCameraScan = async () => {
    setCameraError(null);
    scanBusyRef.current = false;
    if (!window.isSecureContext) {
      setCameraError('Camera access requires HTTPS. Please open the app over https:// or use "Scan from Photo" below.');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser. Use "Scan from Photo" or paste the Desk Code below.');
      return;
    }
    try {
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
      } catch {
        // Fallback for laptops/desktops without a rear-facing camera constraint
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;
      setCameraActive(true);
    } catch (err: any) {
      const name = err?.name || '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError('Camera permission denied. Allow camera access in your browser address bar settings, then tap Start Camera again.');
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError('No camera detected on this device. Use "Scan from Photo" or paste the Desk Code below.');
      } else {
        setCameraError('Could not start camera. Close other apps using the camera or use "Scan from Photo" below.');
      }
    }
  };

  // Attach stream to <video> and run cross-browser jsQR frame loop once mounted
  useEffect(() => {
    if (!cameraActive || !streamRef.current) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;
    video.srcObject = streamRef.current;
    video.setAttribute('playsinline', 'true');
    video.play().catch(() => {});

    const scanFrame = () => {
      if (cancelled || !streamRef.current || !videoRef.current) return;
      const v = videoRef.current;
      if (v.readyState >= 2 && v.videoWidth > 0 && v.videoHeight > 0 && !scanBusyRef.current) {
        const canvas = canvasRef.current || document.createElement('canvas');
        canvasRef.current = canvas;
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
          if (code?.data) {
            scanBusyRef.current = true;
            stopCamera();
            performDeskScan(code.data);
            return;
          }
        }
      }
      rafRef.current = requestAnimationFrame(scanFrame);
    };
    rafRef.current = requestAnimationFrame(scanFrame);

    return () => {
      cancelled = true;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [cameraActive]);

  const handleImageScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setCameraError(null);
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const code = jsQR(imageData.data, imageData.width, imageData.height, { inversionAttempts: 'attemptBoth' });
        if (code?.data) {
          performDeskScan(code.data);
        } else {
          setCameraError('No QR code found in that image. Try a clearer, well-lit photo of the Gym Desk QR.');
        }
      } catch {
        setCameraError('Could not read the selected image.');
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setCameraError('Could not load the selected image.');
    };
    img.src = url;
  };

  const openScannerModal = () => {
    setCameraError(null);
    setShowScanner(true);
  };

  const closeScannerModal = () => {
    stopCamera();
    setShowScanner(false);
  };

  const submitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api('/api/engagement/feedback', {
        method: 'POST',
        body: JSON.stringify({ ...fbForm, memberId: data?.member?.id, memberName: data?.member?.fullName }),
      });
      toast('Feedback submitted! Thank you.', 'success');
      setShowFeedback(false);
      setFbForm({ type: 'FEEDBACK', category: 'FACILITY', rating: 5, subject: '', message: '' });
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  if (loading && !data) return <LoadingState text="Loading your personal fitness portal..." />;
  if (!data?.member) {
    return (
      <div className="card p-10 text-center max-w-md mx-auto mt-10">
        <h2 className="text-xl font-bold text-red-500">No Member Profile Found</h2>
        <p className="text-sm text-zinc-400 mt-2">This account is not linked to an active member record.</p>
      </div>
    );
  }

  const { member, announcements = [], activeCheckIn, attendanceStats } = data;
  const activeMs = member.memberships?.[0];
  const diet = member.dietPlans?.[0];
  const totalVisits = attendanceStats?.totalVisits ?? (member.attendance || []).filter((a: any) => a.status === 'ALLOWED').length;
  const thisMonthVisits = attendanceStats?.thisMonthVisits ?? 0;
  const totalMinutes = attendanceStats?.totalMinutes ?? 0;
  const totalHoursLabel = totalMinutes >= 60 ? `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m` : `${totalMinutes}m`;

  return (
    <div className="space-y-6">
      {/* Desk Scan Status Banner */}
      {scanning && (
        <div className="card p-4 border-sky-500/40 bg-sky-500/10 flex items-center gap-3 text-sm text-sky-300">
          <Loader2 className="w-5 h-5 animate-spin shrink-0" />
          Processing your Gym Desk QR scan...
        </div>
      )}
      {scanResult && (
        <div
          className={`card p-4 flex items-center justify-between gap-3 text-sm ${
            scanResult.ok
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {scanResult.ok ? <CheckCircle2 className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
            <div>
              <p className="font-bold">{scanResult.action === 'CHECK_OUT' ? 'Checked Out' : scanResult.action === 'CHECK_IN' ? 'Checked In' : 'Scan Result'}</p>
              <p className="text-xs opacity-90">{scanResult.message}</p>
            </div>
          </div>
          <button onClick={() => setScanResult(null)} className="text-xs opacity-70 hover:opacity-100">Dismiss</button>
        </div>
      )}

      {/* Hero QR Pass */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-7 bg-gradient-to-br from-[#0f1021] via-[#1c1018] to-[#09090d] border border-white/10 text-white shadow-2xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-red-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="space-y-2 text-center md:text-left">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
            <Badge label={member.status} />
            {activeCheckIn ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <LogIn className="w-3 h-3" /> Inside Gym since {formatDateTime(activeCheckIn.checkInTime)}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-zinc-800 text-zinc-300 border border-zinc-700">
                <LogOut className="w-3 h-3" /> Not Checked In
              </span>
            )}
          </div>
          <h1 className="text-3xl font-black tracking-tight">Welcome, {member.fullName}!</h1>
          <p className="text-sm text-zinc-400">
            Member ID: <strong className="text-red-400 font-mono">{member.memberCode}</strong>
          </p>
          <p className="text-sm text-zinc-300">
            Plan: <strong>{activeMs?.plan?.name || 'None'}</strong> {activeMs && `• Valid till ${formatDate(activeMs.endDate)}`}
          </p>
          <div className="flex flex-wrap justify-center md:justify-start gap-2 pt-2">
            <button onClick={openScannerModal} className="btn-primary !text-xs">
              <QrCode className="w-3.5 h-3.5" /> {activeCheckIn ? 'Scan Desk QR to Check Out' : 'Scan Desk QR to Check In'}
            </button>
            <button onClick={() => setShowFeedback(true)} className="btn-secondary !text-xs">
              <MessageSquare className="w-3.5 h-3.5 text-amber-400" /> Feedback
            </button>
            <button onClick={() => window.print()} className="btn-secondary !text-xs">
              <Printer className="w-3.5 h-3.5" /> Print Pass
            </button>
          </div>
        </div>
        <div className="p-3 bg-white rounded-2xl shadow-xl shrink-0 text-center">
          <QRCodeSVG value={member.qrToken} size={130} />
          <p className="text-[10px] font-mono font-bold text-zinc-800 mt-1.5">{member.memberCode}</p>
        </div>
      </div>

      {/* Attendance Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-interactive p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-semibold">Total Attendance</p>
          <p className="text-3xl font-black text-emerald-500 dark:text-emerald-400 mt-1">{totalVisits}</p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-0.5">All-time visits</p>
        </div>
        <div className="card-interactive p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-semibold">This Month</p>
          <p className="text-3xl font-black text-sky-500 dark:text-sky-400 mt-1">{thisMonthVisits}</p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-0.5">Visits this month</p>
        </div>
        <div className="card-interactive p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-semibold">Workout Time</p>
          <p className="text-3xl font-black text-amber-500 dark:text-amber-400 mt-1">{totalHoursLabel}</p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-0.5">Total logged duration</p>
        </div>
        <div className="card-interactive p-4">
          <p className="text-[11px] uppercase tracking-wider text-slate-500 dark:text-zinc-400 font-semibold">Last Check-In</p>
          <p className="text-sm font-bold text-slate-900 dark:text-white mt-2">
            {attendanceStats?.lastVisitAt ? formatDate(attendanceStats.lastVisitAt) : 'No visits yet'}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-zinc-500 mt-0.5">
            {activeCheckIn ? 'Currently inside' : 'Ready to check in'}
          </p>
        </div>
      </div>

      {/* Announcements + Referrals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-bold mb-3">Gym Announcements</h3>
          <div className="space-y-2.5 text-xs">
            {announcements.length === 0 ? <p className="text-slate-500 dark:text-zinc-500">No announcements.</p> : announcements.map((a: any) => (
              <div key={a.id} className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800">
                <p className="font-bold text-red-500 dark:text-red-400">{a.title}</p>
                <p className="text-slate-600 dark:text-zinc-300 mt-0.5">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card p-5 bg-gradient-to-br from-amber-500/10 to-transparent border-amber-500/30">
          <h3 className="font-bold flex items-center gap-2"><Gift className="w-4 h-4 text-amber-500 dark:text-amber-400" /> Refer & Earn</h3>
          <p className="text-3xl font-black text-amber-500 dark:text-amber-400 mt-2">{member.rewardPoints ?? 0} <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">pts</span></p>
          <p className="text-xs text-slate-600 dark:text-zinc-400 mt-1">Share code <strong className="font-mono text-slate-900 dark:text-white">{member.referralCode || '—'}</strong> to earn 250 pts per signup!</p>
        </div>
      </div>

      {/* Attendance & Payments */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card p-5">
          <h3 className="font-bold mb-3">My Recent Attendance</h3>
          <div className="space-y-2 text-xs">
            {(member.attendance || []).length === 0 ? (
              <p className="text-slate-500 dark:text-zinc-500">No check-ins yet. Scan the Gym Desk QR at the front desk to check in!</p>
            ) : (
              (member.attendance || []).slice(0, 8).map((a: any) => (
                <div key={a.id} className="flex justify-between items-center p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200/70 dark:border-zinc-800/60">
                  <div>
                    <p className="font-medium text-slate-800 dark:text-zinc-200">{formatDateTime(a.checkInTime)}</p>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-500">{a.method} • {a.status}</p>
                  </div>
                  <span className={a.durationMins ? 'text-slate-600 dark:text-zinc-300' : 'text-emerald-600 dark:text-emerald-400 font-semibold'}>
                    {a.durationMins ? `${a.durationMins} min` : a.status === 'ALLOWED' ? 'Active' : 'Denied'}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-bold mb-3">My Payments</h3>
          <div className="space-y-2 text-xs">
            {(member.payments || []).length === 0 ? (
              <p className="text-slate-500 dark:text-zinc-500">No payment receipts yet.</p>
            ) : (
              (member.payments || []).slice(0, 8).map((p: any) => (
                <div key={p.id} className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800/60">
                  <span>{p.receiptNumber} • {formatDate(p.paidAt)}</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">{formatINR(p.amount)}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Diet Plan (if assigned) */}
      {diet && (
        <div className="card p-5">
          <h3 className="font-bold flex items-center gap-2 mb-3"><Utensils className="w-4 h-4 text-emerald-500" /> My Diet Plan</h3>
          <div className="space-y-2 text-xs">
            <p className="font-semibold text-sm">{diet.title} — {diet.targetCalories} kcal</p>
            <p className="text-slate-500 dark:text-zinc-400">P: {diet.proteinGrams}g • C: {diet.carbsGrams}g • F: {diet.fatGrams}g • Water: {diet.waterLiters}L</p>
            {(diet.details || []).map((m: any) => (
              <div key={m.id} className="flex justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-900 border border-slate-200/70 dark:border-zinc-800/60">
                <span><strong className="text-emerald-600 dark:text-emerald-400">{m.mealType}</strong> {m.foodName}</span>
                <span className="text-slate-500 dark:text-zinc-400">{m.calories} kcal</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Body Progress Chart */}
      {(member.measurements || []).length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold mb-3">My Weight & BMI Journey</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={member.measurements.map((m: any) => ({ ...m, d: formatDate(m.recordedAt) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? '#27272a' : '#e2e8f0'} opacity={0.5} />
                <XAxis dataKey="d" stroke={isDark ? '#71717a' : '#64748b'} fontSize={11} />
                <YAxis stroke={isDark ? '#71717a' : '#64748b'} fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#111117' : '#ffffff',
                    borderColor: isDark ? '#27272a' : '#e2e8f0',
                    borderRadius: 12,
                    color: isDark ? '#f4f4f5' : '#0f172a',
                  }}
                />
                <Line type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#ef4444" strokeWidth={2.5} />
                <Line type="monotone" dataKey="bmi" name="BMI" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Scan Desk QR Modal */}
      <Modal open={showScanner} onClose={closeScannerModal} title="Scan Gym Desk QR" size="sm">
        <div className="space-y-4">
          <p className="text-xs text-zinc-400">
            Scan the QR displayed on the Gym Owner&apos;s Attendance page to toggle your Check-In / Check-Out automatically.
          </p>

          {cameraActive ? (
            <div className="space-y-2">
              <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
                <video ref={videoRef} className="w-full h-full object-cover" playsInline muted autoPlay />
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="w-44 h-44 rounded-2xl border-2 border-red-500/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)]" />
                </div>
              </div>
              <p className="text-[11px] text-center text-zinc-400">Align the Gym Desk QR inside the red frame</p>
              <button type="button" onClick={stopCamera} className="btn-secondary w-full !text-xs">Stop Camera</button>
            </div>
          ) : (
            <div className="space-y-2">
              <button type="button" onClick={startCameraScan} className="btn-primary w-full">
                <Camera className="w-4 h-4" /> Start Camera QR Scanner
              </button>
              <label className="btn-secondary w-full cursor-pointer !text-xs">
                <ImageIcon className="w-4 h-4" /> Scan from Phone Camera / Photo
                <input type="file" accept="image/*" capture="environment" hidden onChange={handleImageScan} />
              </label>
            </div>
          )}

          {cameraError && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs">
              {cameraError}
            </div>
          )}

          <div className="pt-3 border-t border-zinc-800 space-y-2">
            <label className="label">Or enter Desk QR Code / Link</label>
            <input
              className="input font-mono text-xs"
              placeholder="e.g. IPDESK-XXXXXX"
              value={manualDeskToken}
              onChange={(e) => setManualDeskToken(e.target.value)}
            />
            <button
              type="button"
              disabled={!manualDeskToken.trim() || scanning}
              onClick={() => performDeskScan(manualDeskToken)}
              className="btn-secondary w-full"
            >
              {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <QrCode className="w-4 h-4" />}
              {activeCheckIn ? 'Submit Check-Out' : 'Submit Check-In'}
            </button>
          </div>
        </div>
      </Modal>

      {/* Member Feedback Modal */}
      <Modal open={showFeedback} onClose={() => setShowFeedback(false)} title="Send Feedback to Gym" size="sm">
        <form onSubmit={submitFeedback} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Type</label>
              <select className="input" value={fbForm.type} onChange={(e) => setFbForm({ ...fbForm, type: e.target.value })}>
                <option value="FEEDBACK">Feedback</option>
                <option value="COMPLAINT">Complaint</option>
                <option value="SUGGESTION">Suggestion</option>
              </select>
            </div>
            <div>
              <label className="label">Rating</label>
              <select className="input" value={fbForm.rating} onChange={(e) => setFbForm({ ...fbForm, rating: Number(e.target.value) })}>
                {[5, 4, 3, 2, 1].map((r) => (
                  <option key={r} value={r}>{r} Star{r > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label">Subject *</label>
            <input required className="input" value={fbForm.subject} onChange={(e) => setFbForm({ ...fbForm, subject: e.target.value })} />
          </div>
          <div>
            <label className="label">Message *</label>
            <textarea required rows={3} className="input" value={fbForm.message} onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })} />
          </div>
          <button type="submit" className="btn-primary w-full">Submit Feedback</button>
        </form>
      </Modal>
    </div>
  );
}
