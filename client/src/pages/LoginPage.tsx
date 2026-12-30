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
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Super Admin',
    email: 'admin@ironpulse.in',
    pass: 'Admin@123',
    activeClass: 'border-red-500/80 bg-red-500/20 text-red-200 shadow-[0_0_16px_rgba(239,68,68,0.25)]',
    idleClass: 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-red-500/50 hover:text-red-200',
  },
  {
    role: 'Gym Owner',
    email: 'owner@ironpulse.in',
    pass: 'Admin@123',
    activeClass: 'border-amber-500/80 bg-amber-500/20 text-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.25)]',
    idleClass: 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-amber-500/50 hover:text-amber-200',
  },
  {
    role: 'Member',
    email: 'member@ironpulse.in',
    pass: 'Member@123',
    activeClass: 'border-emerald-500/80 bg-emerald-500/20 text-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.25)]',
    idleClass: 'border-white/10 bg-white/[0.04] text-zinc-300 hover:border-emerald-500/50 hover:text-emerald-200',
  },
];

const STARS = [
  { top: '8%', left: '12%', size: 2, delay: '0s', duration: '3.5s' },
  { top: '16%', left: '28%', size: 1.5, delay: '1.1s', duration: '4.2s' },
  { top: '11%', left: '48%', size: 2.5, delay: '0.5s', duration: '3.8s' },
  { top: '24%', left: '72%', size: 2, delay: '1.7s', duration: '4.6s' },
  { top: '9%', left: '86%', size: 1.5, delay: '0.3s', duration: '3.2s' },
  { top: '34%', left: '18%', size: 2, delay: '2.1s', duration: '4.5s' },
  { top: '42%', left: '41%', size: 1.5, delay: '0.8s', duration: '3.9s' },
  { top: '38%', left: '63%', size: 2.5, delay: '1.4s', duration: '4.1s' },
  { top: '47%', left: '88%', size: 2, delay: '2.4s', duration: '3.7s' },
  { top: '58%', left: '9%', size: 1.5, delay: '0.9s', duration: '4.3s' },
  { top: '65%', left: '33%', size: 2, delay: '1.9s', duration: '3.6s' },
  { top: '62%', left: '54%', size: 1.5, delay: '0.2s', duration: '4.8s' },
  { top: '71%', left: '79%', size: 2.5, delay: '1.3s', duration: '4.0s' },
  { top: '82%', left: '21%', size: 2, delay: '2.6s', duration: '3.4s' },
  { top: '86%', left: '46%', size: 1.5, delay: '0.7s', duration: '4.4s' },
  { top: '79%', left: '67%', size: 2, delay: '1.6s', duration: '3.9s' },
  { top: '91%', left: '91%', size: 2, delay: '2.0s', duration: '4.2s' },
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#04050a] text-white relative overflow-hidden">
      {/* Universe Deep-Space Nebula & Cosmic Mesh Background */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 15% 20%, rgba(220, 38, 38, 0.18), transparent 60%), radial-gradient(ellipse 70% 55% at 85% 15%, rgba(99, 102, 241, 0.18), transparent 60%), radial-gradient(ellipse 75% 60% at 55% 90%, rgba(168, 85, 247, 0.14), transparent 60%), linear-gradient(180deg, #04050a 0%, #070812 50%, #04050a 100%)',
        }}
      />

      {/* Floating Cosmic Aurora Orbs */}
      <div className="pointer-events-none fixed -top-36 -left-36 w-[520px] h-[520px] rounded-full bg-red-600/20 blur-[140px] animate-float-slow" />
      <div className="pointer-events-none fixed top-1/4 -right-32 w-[460px] h-[460px] rounded-full bg-indigo-600/20 blur-[140px] animate-float-slower" />
      <div className="pointer-events-none fixed -bottom-40 left-1/3 w-[440px] h-[440px] rounded-full bg-purple-600/15 blur-[140px] animate-float-slow" />

      {/* Twinkling Starfield */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        {STARS.map((s, idx) => (
          <span
            key={idx}
            className="absolute rounded-full bg-white animate-twinkle"
            style={{
              top: s.top,
              left: s.left,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDelay: s.delay,
              animationDuration: s.duration,
              boxShadow: '0 0 8px rgba(255,255,255,0.65)',
            }}
          />
        ))}
      </div>

      {/* Subtle Cosmic Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />

      {/* Brand Showcase Panel */}
      <div className="relative z-10 hidden lg:flex lg:w-[54%] flex-col justify-between p-14 border-r border-white/[0.08] backdrop-blur-[2px]">
        <div className="flex items-center gap-3.5 animate-fade-in-up">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 via-rose-600 to-red-700 flex items-center justify-center shadow-[0_0_32px_rgba(239,68,68,0.45)] ring-1 ring-white/20">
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

        <div className="space-y-8 max-w-xl animate-fade-in-up">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md text-red-300 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-red-400" /> Next-Gen Gym Operations &amp; RBAC
            </span>
            <h1 className="text-5xl font-black leading-[1.08] tracking-tight">
              Run your gym with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-rose-400 to-indigo-400">
                cosmic precision
              </span>
              .
            </h1>
            <p className="text-zinc-300/85 text-base leading-relaxed">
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
                className="p-4 rounded-2xl bg-white/[0.04] backdrop-blur-xl border border-white/10 hover:border-red-400/40 hover:-translate-y-0.5 transition-all duration-300"
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-red-500/25 to-indigo-500/20 border border-white/15 flex items-center justify-center mb-3">
                  <f.icon className="w-4 h-4 text-red-300" />
                </div>
                <p className="text-sm font-bold text-white">{f.title}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-400/80">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-red-400" />
            © 2026 IronPulse Fitness
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            All systems operational
          </span>
        </div>
      </div>

      {/* Sign In Card Panel */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[430px] animate-fade-in-up">
          <div className="lg:hidden flex items-center gap-2.5 justify-center mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.45)]">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tight">
              IRON<span className="text-red-500">PULSE</span>
            </span>
          </div>

          <div className="rounded-3xl bg-white/[0.05] backdrop-blur-2xl border border-white/15 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)] p-7 sm:p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-white">Welcome back</h2>
              <p className="text-sm text-zinc-400 mt-1">Sign in to access your IronPulse workspace.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label !text-zinc-300">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input !pl-10 !py-2.5 !bg-black/40 !border-white/10 focus:!border-red-400/80 !text-white !rounded-xl"
                    placeholder="you@ironpulse.in"
                  />
                </div>
              </div>

              <div>
                <label className="label !text-zinc-300">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input !pl-10 !pr-10 !py-2.5 !bg-black/40 !border-white/10 focus:!border-red-400/80 !text-white !rounded-xl"
                    placeholder="••••••••"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-200 transition"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full !py-3 !rounded-xl font-bold shadow-[0_8px_28px_rgba(220,38,38,0.45)] hover:shadow-[0_12px_32px_rgba(220,38,38,0.55)] transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="pt-4 border-t border-white/10 space-y-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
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
                      className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold border transition-all duration-200 ${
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

          <p className="text-center text-[11px] text-zinc-500 mt-6 lg:hidden">
            © 2026 IronPulse Fitness. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
