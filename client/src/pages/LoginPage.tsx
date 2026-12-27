import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Dumbbell, Lock, Mail, Loader2, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const DEMO_ACCOUNTS = [
  { role: 'Super Admin', email: 'admin@ironpulse.in', pass: 'Admin@123', color: 'border-red-500/40 text-red-400' },
  { role: 'Gym Owner', email: 'owner@ironpulse.in', pass: 'Admin@123', color: 'border-amber-500/40 text-amber-400' },
  { role: 'Member', email: 'member@ironpulse.in', pass: 'Member@123', color: 'border-zinc-500/40 text-zinc-300' },
];

export function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('admin@ironpulse.in');
  const [password, setPassword] = useState('Admin@123');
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
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#09090b] text-white">
      {/* Brand Hero */}
      <div className="relative hidden lg:flex lg:w-1/2 flex-col justify-between p-12 overflow-hidden bg-gradient-to-br from-[#0f0f14] via-[#120b0d] to-[#09090b] border-r border-zinc-800/80">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full bg-red-600/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 rounded-full bg-red-900/15 blur-[120px] pointer-events-none" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center shadow-glow">
            <Dumbbell className="w-6 h-6 text-white" />
          </div>
          <div>
            <p className="text-xl font-black tracking-tight">
              IRON<span className="text-red-500">PULSE</span>
            </p>
            <p className="text-[11px] uppercase tracking-[0.25em] text-zinc-400">Enterprise Gym ERP</p>
          </div>
        </div>

        <div className="relative z-10 space-y-6 max-w-lg">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> RBAC Access Control • Live QR Check-In
          </span>
          <h1 className="text-4xl font-extrabold leading-tight tracking-tight">
            Power every rep, renewal, and rupee from one command center.
          </h1>
          <p className="text-zinc-400 text-sm leading-relaxed">
            Built for modern fitness chains. Manage members, memberships, QR attendance, UPI & GST billing, trainers, workout & diet plans, inventory POS, equipment depreciation, staff payroll, and real-time P&L analytics.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-2">
            {[
              { label: 'Core Modules', value: '5' },
              { label: 'Access Control', value: 'RBAC' },
              { label: 'User Roles', value: '3' },
            ].map((s) => (
              <div key={s.label} className="p-4 rounded-2xl bg-zinc-900/70 border border-zinc-800">
                <p className="text-2xl font-bold text-white">{s.value}</p>
                <p className="text-xs text-zinc-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-zinc-500">© 2026 IronPulse Fitness Technologies. All rights reserved.</p>
      </div>

      {/* Login Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-6">
          <div className="lg:hidden flex items-center gap-2.5 justify-center mb-4">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-red-700 flex items-center justify-center">
              <Dumbbell className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-black">
              IRON<span className="text-red-500">PULSE</span>
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-bold">Sign in to your account</h2>
            <p className="text-sm text-zinc-400 mt-1">Enter your credentials or select a demo role below.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input !pl-10 !bg-[#131318] !border-zinc-800 !text-white"
                  placeholder="admin@ironpulse.in"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input !pl-10 !bg-[#131318] !border-zinc-800 !text-white"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArrowRight className="w-4 h-4" />}
              Sign In
            </button>
          </form>

          <div className="pt-2 border-t border-zinc-800/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
              Quick Demo Role Autofill
            </p>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium border bg-zinc-900/70 hover:bg-zinc-800 transition ${acc.color}`}
                >
                  {acc.role}
                </button>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-zinc-400 pt-2">
            New member?{' '}
            <Link to="/register" className="text-red-400 hover:text-red-300 font-semibold">
              Register Online & Join Today →
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
