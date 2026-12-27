import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Dumbbell,
  Lock,
  Mail,
  Loader2,
  ShieldCheck,
  ArrowRight,
  Eye,
  EyeOff,
  QrCode,
  Users,
  BellRing,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Super Admin',
    email: 'admin@ironpulse.in',
    pass: 'Admin@123',
    activeClass: 'border-red-500 bg-red-500/15 text-red-300',
    idleClass: 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-red-500/50 hover:text-red-300',
  },
  {
    role: 'Gym Owner',
    email: 'owner@ironpulse.in',
    pass: 'Admin@123',
    activeClass: 'border-amber-500 bg-amber-500/15 text-amber-300',
    idleClass: 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-amber-500/50 hover:text-amber-300',
  },
  {
    role: 'Member',
    email: 'member@ironpulse.in',
    pass: 'Member@123',
    activeClass: 'border-emerald-500 bg-emerald-500/15 text-emerald-300',
    idleClass: 'border-zinc-800 bg-zinc-900/70 text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-300',
  },
];

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('admin@ironpulse.in');
  const [password, setPassword] = useState('Admin@123');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const u = await login(email, password);
      toast(`Welcome back, ${u.fullName}!`, 'success');
      const next = searchParams.get('next');
      if (next && next.startsWith('/') && !next.startsWith('//')) {
        navigate(next, { replace: true });
      } else {
        navigate(u.role === 'MEMBER' ? '/portal' : '/');
      }
    } catch (err: any) {
      toast(err.message || 'Login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#070709] text-white relative overflow-hidden">
      {/* Subtle Background Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />

      {/* Brand Showcase Panel */}
      <div className="relative hidden lg:flex lg:w-[54%] flex-col justify-between p-14 overflow-hidden bg-gradient-to-br from-[#0e0e13] via-[#17090c] to-[#070709] border-r border-zinc-800/70">
        <div className="absolute -top-40 -left-40 w-[480px] h-[480px] rounded-full bg-red-600/20 blur-[140px] pointer-events-none" />
        <div className="absolute -bottom-32 right-0 w-[420px] h-[420px] rounded-full bg-red-900/20 blur-[130px] pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-[0_0_30px_rgba(239,68,68,0.45)]">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-2xl font-black tracking-tight leading-none">
              IRON<span className="text-red-500">PULSE</span>
            </p>
            <p className="text-[10px] uppercase tracking-[0.28em] text-zinc-400 mt-1">
              Gym Management Suite
            </p>
          </div>
        </div>

        <div className="relative z-10 space-y-8 max-w-xl">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5" /> Secure Role-Based Gym Platform
            </span>
            <h1 className="text-5xl font-black leading-[1.08] tracking-tight">
              Run your gym with <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-red-600">precision</span> and speed.
            </h1>
            <p className="text-zinc-400 text-base leading-relaxed">
              Manage members, subscription plans, live Desk QR attendance, alerts, feedback, and granular role-based permissions from one sleek command center.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3.5">
            {[
              { icon: QrCode, title: 'Desk QR', desc: 'Instant check-in & out' },
              { icon: Users, title: 'Members', desc: 'Plans & renewals' },
              { icon: BellRing, title: 'Alerts', desc: 'Feedback & notices' },
            ].map((f) => (
              <div
                key={f.title}
                className="p-4 rounded-2xl bg-zinc-900/60 backdrop-blur-md border border-zinc-800/80 hover:border-red-500/40 transition"
              >
                <div className="w-8 h-8 rounded-lg bg-red-500/15 border border-red-500/25 flex items-center justify-center mb-3">
                  <f.icon className="w-4 h-4 text-red-400" />
                </div>
                <p className="text-sm font-bold text-white">{f.title}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500">
          <span>© 2026 IronPulse Fitness</span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            All systems operational
          </span>
        </div>
      </div>

      {/* Sign In Card Panel */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="absolute top-1/4 right-1/4 w-72 h-72 rounded-full bg-red-600/10 blur-[120px] pointer-events-none lg:hidden" />

        <div className="w-full max-w-[420px]">
          <div className="lg:hidden flex items-center gap-2.5 justify-center mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.4)]">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tight">
              IRON<span className="text-red-500">PULSE</span>
            </span>
          </div>

          <div className="rounded-3xl bg-[#101015]/90 backdrop-blur-xl border border-zinc-800/90 shadow-2xl p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Welcome back</h2>
              <p className="text-sm text-zinc-400 mt-1">Sign in to access your IronPulse workspace.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label text-zinc-300">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input !pl-10 !py-2.5 !bg-[#16161d] !border-zinc-800 focus:!border-red-500/70 !text-white !rounded-xl"
                    placeholder="you@ironpulse.in"
                  />
                </div>
              </div>

              <div>
                <label className="label text-zinc-300">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input !pl-10 !pr-10 !py-2.5 !bg-[#16161d] !border-zinc-800 focus:!border-red-500/70 !text-white !rounded-xl"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full !py-3 !rounded-xl font-bold shadow-[0_8px_24px_rgba(220,38,38,0.35)] hover:shadow-[0_10px_28px_rgba(220,38,38,0.45)] transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="pt-4 border-t border-zinc-800/80 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Quick Role Access
              </p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map((acc) => {
                  const isActive = email === acc.email;
                  return (
                    <button
                      key={acc.email}
                      type="button"
                      onClick={() => {
                        setEmail(acc.email);
                        setPassword(acc.pass);
                      }}
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition ${
                        isActive ? acc.activeClass : acc.idleClass
                      }`}
                    >
                      {acc.role}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <p className="text-center text-[11px] text-zinc-600 mt-6 lg:hidden">
            © 2026 IronPulse Fitness. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
