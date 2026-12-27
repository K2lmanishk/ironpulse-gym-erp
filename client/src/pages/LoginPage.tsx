import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
  BarChart3,
  Crown,
  UserCheck,
  Shield,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  {
    role: 'Super Admin',
    email: 'admin@ironpulse.in',
    pass: 'Admin@123',
    icon: Shield,
    badge: 'Full Access',
    activeClass:
      'border-red-500/80 bg-gradient-to-b from-red-500/20 to-red-600/10 text-red-200 shadow-[0_0_20px_rgba(239,68,68,0.2)]',
    idleClass:
      'border-zinc-800/90 bg-zinc-900/60 text-zinc-300 hover:border-red-500/40 hover:bg-zinc-900 hover:text-white',
    iconClass: 'text-red-400',
  },
  {
    role: 'Gym Owner',
    email: 'owner@ironpulse.in',
    pass: 'Admin@123',
    icon: Crown,
    badge: 'Operations',
    activeClass:
      'border-amber-500/80 bg-gradient-to-b from-amber-500/20 to-amber-600/10 text-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.18)]',
    idleClass:
      'border-zinc-800/90 bg-zinc-900/60 text-zinc-300 hover:border-amber-500/40 hover:bg-zinc-900 hover:text-white',
    iconClass: 'text-amber-400',
  },
  {
    role: 'Member',
    email: 'member@ironpulse.in',
    pass: 'Member@123',
    icon: UserCheck,
    badge: 'Self-Service',
    activeClass:
      'border-emerald-500/80 bg-gradient-to-b from-emerald-500/20 to-emerald-600/10 text-emerald-200 shadow-[0_0_20px_rgba(16,185,129,0.18)]',
    idleClass:
      'border-zinc-800/90 bg-zinc-900/60 text-zinc-300 hover:border-emerald-500/40 hover:bg-zinc-900 hover:text-white',
    iconClass: 'text-emerald-400',
  },
];

const FEATURES = [
  { icon: QrCode, title: 'Desk QR Attendance', desc: 'Instant check-in & check-out with zero friction' },
  { icon: Users, title: 'Smart Memberships', desc: 'Automated renewals, GST invoices & history' },
  { icon: BarChart3, title: 'Real-Time Analytics', desc: 'Revenue trends, retention & active headcount' },
  { icon: BellRing, title: 'Alerts & Feedback', desc: 'Role-scoped notifications & member requests' },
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
      const u = await login(email.trim(), password);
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#060608] text-white relative overflow-hidden selection:bg-red-500/30 selection:text-red-100">
      {/* Ambient Radial Mesh & Subtle Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)',
          backgroundSize: '56px 56px',
        }}
      />
      <div className="pointer-events-none absolute -top-48 -left-48 w-[560px] h-[560px] rounded-full bg-red-600/20 blur-[150px]" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-[460px] h-[460px] rounded-full bg-red-950/35 blur-[140px]" />

      {/* Left Brand Showcase Panel */}
      <div className="relative hidden lg:flex lg:w-[55%] flex-col justify-between p-12 xl:p-16 border-r border-zinc-800/70 bg-gradient-to-br from-[#0d0d12]/90 via-[#15080b]/85 to-[#060608]/95 backdrop-blur-sm">
        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 via-red-600 to-red-800 flex items-center justify-center shadow-[0_0_32px_rgba(239,68,68,0.45)] ring-1 ring-white/15">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-2xl font-black tracking-tight leading-none">
                IRON<span className="text-red-500">PULSE</span>
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-zinc-400 mt-1">
                Gym ERP Command Center
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-zinc-900/80 border border-zinc-800 text-[11px] font-medium text-zinc-300">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Cloud API Live
          </span>
        </div>

        {/* Hero Copy & Feature Grid */}
        <div className="relative z-10 space-y-8 max-w-xl my-auto py-8">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-semibold tracking-wide">
              <ShieldCheck className="w-3.5 h-3.5" /> Enterprise RBAC • JWT Secured
            </span>
            <h1 className="text-4xl xl:text-5xl font-black leading-[1.08] tracking-tight">
              Run your fitness business with{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-rose-500 to-red-600">
                total precision.
              </span>
            </h1>
            <p className="text-zinc-400 text-base leading-relaxed">
              One unified platform for multi-branch gym operations—member onboarding, GST billing, live QR attendance, and real-time analytics built for speed.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="group p-4 rounded-2xl bg-zinc-900/55 backdrop-blur-md border border-zinc-800/80 hover:border-red-500/40 hover:bg-zinc-900/80 transition-all duration-200"
              >
                <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
                  <f.icon className="w-4 h-4 text-red-400" />
                </div>
                <p className="text-sm font-bold text-white">{f.title}</p>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Trust Strip */}
        <div className="relative z-10 flex items-center justify-between text-xs text-zinc-500 pt-4 border-t border-zinc-800/60">
          <span>© 2026 IronPulse Fitness Systems</span>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> 34 RBAC Permissions
            </span>
            <span className="inline-flex items-center gap-1.5 text-zinc-400">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> INR GST Ready
            </span>
          </div>
        </div>
      </div>

      {/* Right Sign In Form Panel */}
      <div className="relative z-10 flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-[440px]">
          {/* Mobile Brand Header */}
          <div className="lg:hidden flex flex-col items-center gap-2 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-[0_0_24px_rgba(239,68,68,0.45)] ring-1 ring-white/15">
              <Dumbbell className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-black tracking-tight">
              IRON<span className="text-red-500">PULSE</span>
            </span>
            <span className="text-[11px] uppercase tracking-[0.22em] text-zinc-500">
              Gym ERP Command Center
            </span>
          </div>

          {/* Glassmorphic Card */}
          <div className="relative rounded-3xl bg-[#101016]/90 backdrop-blur-xl border border-zinc-800/90 shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden">
            {/* Subtle top accent highlight */}
            <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-red-500/80 to-transparent" />

            <div className="p-7 sm:p-9 space-y-6">
              <div>
                <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-white">
                  Sign in to workspace
                </h2>
                <p className="text-sm text-zinc-400 mt-1.5">
                  Enter your credentials or pick a demo role below.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="label text-zinc-300 text-xs font-semibold">
                    Email Address
                  </label>
                  <div className="relative group">
                    <Mail className="w-4 h-4 text-zinc-500 group-focus-within:text-red-400 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="input !pl-10 !py-3 !bg-[#16161f] !border-zinc-800 focus:!border-red-500/70 focus:!ring-2 focus:!ring-red-500/20 !text-white !rounded-xl transition-all"
                      placeholder="you@ironpulse.in"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="login-password" className="label text-zinc-300 text-xs font-semibold">
                    Password
                  </label>
                  <div className="relative group">
                    <Lock className="w-4 h-4 text-zinc-500 group-focus-within:text-red-400 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input !pl-10 !pr-11 !py-3 !bg-[#16161f] !border-zinc-800 focus:!border-red-500/70 focus:!ring-2 focus:!ring-red-500/20 !text-white !rounded-xl transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800/70 transition"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full !py-3.5 !rounded-xl font-bold text-sm tracking-wide shadow-[0_8px_28px_rgba(220,38,38,0.38)] hover:shadow-[0_12px_32px_rgba(220,38,38,0.5)] active:scale-[0.99] transition-all mt-1"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Signing in...
                    </>
                  ) : (
                    <>
                      Sign In <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Quick Demo Role Switcher */}
              <div className="pt-5 border-t border-zinc-800/80 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    Quick Demo Access
                  </p>
                  <span className="text-[10px] text-zinc-600">Click to autofill</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {DEMO_ACCOUNTS.map((acc) => {
                    const isActive = email === acc.email;
                    const Icon = acc.icon;
                    return (
                      <button
                        key={acc.email}
                        type="button"
                        onClick={() => {
                          setEmail(acc.email);
                          setPassword(acc.pass);
                        }}
                        className={`flex flex-col items-center gap-1 px-2 py-2.5 rounded-xl border transition-all duration-150 ${
                          isActive ? acc.activeClass : acc.idleClass
                        }`}
                      >
                        <Icon className={`w-4 h-4 ${isActive ? '' : acc.iconClass}`} />
                        <span className="text-[11px] font-bold leading-tight">{acc.role}</span>
                        <span className="text-[9px] opacity-70">{acc.badge}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Public Registration Link */}
              <p className="text-center text-xs text-zinc-500 pt-1">
                New gym member?{' '}
                <Link
                  to="/register"
                  className="text-red-400 hover:text-red-300 font-semibold underline-offset-4 hover:underline transition"
                >
                  Register online
                </Link>
              </p>
            </div>
          </div>

          <p className="text-center text-[11px] text-zinc-600 mt-6 lg:hidden">
            © 2026 IronPulse Fitness Systems. All rights reserved.
          </p>
        </div>
      </div>
    </div>
  );
}
