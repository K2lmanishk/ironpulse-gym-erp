import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Activity,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  QrCode,
  TrendingUp,
  AlertCircle,
  Flame,
  Timer,
  Trophy,
  HeartPulse,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-black text-zinc-100 flex items-center justify-center p-4 sm:p-6 lg:p-10">
      <style>{`
        @keyframes pulseDraw {
          0% {
            stroke-dashoffset: 900;
            opacity: 0.25;
          }
          50% {
            opacity: 0.95;
          }
          100% {
            stroke-dashoffset: 0;
            opacity: 0.35;
          }
        }
        @keyframes plateSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes plateSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes floatGym {
          0%, 100% { transform: translateY(0px) rotate(0deg); }
          50% { transform: translateY(-16px) rotate(4deg); }
        }
        @keyframes floatGymAlt {
          0%, 100% { transform: translateY(0px) rotate(-6deg); }
          50% { transform: translateY(14px) rotate(2deg); }
        }
        @keyframes swayBag {
          0%, 100% { transform: rotate(-3deg); }
          50% { transform: rotate(3deg); }
        }
        @keyframes staggerUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes sheenSweep {
          0% { transform: translateX(-120%) skewX(-20deg); }
          100% { transform: translateX(220%) skewX(-20deg); }
        }
        @keyframes shakeError {
          0%, 100% { transform: translateX(0); }
          20%, 60% { transform: translateX(-5px); }
          40%, 80% { transform: translateX(5px); }
        }
        .animate-pulse-draw {
          stroke-dasharray: 900;
          animation: pulseDraw 4.5s ease-in-out infinite;
        }
        .animate-plate-spin {
          animation: plateSpinSlow 42s linear infinite;
        }
        .animate-plate-spin-reverse {
          animation: plateSpinReverse 54s linear infinite;
        }
        .animate-float-gym {
          animation: floatGym 7s ease-in-out infinite;
        }
        .animate-float-gym-alt {
          animation: floatGymAlt 9s ease-in-out infinite;
        }
        .animate-sway-bag {
          transform-origin: top center;
          animation: swayBag 6s ease-in-out infinite;
        }
        .animate-stagger-1 {
          animation: staggerUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.05s both;
        }
        .animate-stagger-2 {
          animation: staggerUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.15s both;
        }
        .animate-stagger-3 {
          animation: staggerUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.25s both;
        }
        .animate-stagger-4 {
          animation: staggerUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) 0.35s both;
        }
        .animate-shake {
          animation: shakeError 0.4s ease-in-out;
        }
        .btn-sheen:hover .sheen-bar {
          animation: sheenSweep 0.85s ease-out;
        }
      `}</style>

      {/* Pure Black Gym Floor Grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(251,191,36,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(251,191,36,0.14) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 82%)',
          WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 82%)',
        }}
      />

      {/* Subtle Warm Amber & Orange Ambient Glows on Pure Black */}
      <div className="pointer-events-none absolute -top-32 -left-28 h-[28rem] w-[28rem] rounded-full bg-amber-500/15 blur-[130px] animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-36 -right-24 h-[30rem] w-[30rem] rounded-full bg-orange-600/15 blur-[140px] animate-float-slower" />
      <div className="pointer-events-none absolute top-1/3 right-1/3 h-[22rem] w-[22rem] rounded-full bg-amber-400/[0.06] blur-[120px]" />

      {/* Gym Element 1: Rotating 45LB Bumper Weight Plate (Top Right) */}
      <svg
        className="pointer-events-none absolute -right-20 -top-20 h-80 w-80 text-amber-400/15 animate-plate-spin"
        viewBox="0 0 200 200"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="100" cy="100" r="92" stroke="currentColor" strokeWidth="6" />
        <circle cx="100" cy="100" r="76" stroke="currentColor" strokeWidth="2" strokeDasharray="10 8" />
        <circle cx="100" cy="100" r="46" stroke="currentColor" strokeWidth="3" />
        <circle cx="100" cy="100" r="22" stroke="currentColor" strokeWidth="5" />
        <text x="100" y="34" textAnchor="middle" fill="currentColor" fontSize="13" fontWeight="700" letterSpacing="2">
          45 LB
        </text>
        <text x="100" y="176" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="700" letterSpacing="2">
          IRONPULSE
        </text>
      </svg>

      {/* Gym Element 2: Rotating Weight Plate (Bottom Left) */}
      <svg
        className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 text-orange-400/15 animate-plate-spin-reverse"
        viewBox="0 0 200 200"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="100" cy="100" r="88" stroke="currentColor" strokeWidth="5" />
        <circle cx="100" cy="100" r="64" stroke="currentColor" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="100" cy="100" r="24" stroke="currentColor" strokeWidth="4" />
        <text x="100" y="36" textAnchor="middle" fill="currentColor" fontSize="12" fontWeight="700" letterSpacing="2">
          20 KG
        </text>
      </svg>

      {/* Gym Element 3: Floating Olympic Barbell (Top Left) */}
      <svg
        className="pointer-events-none absolute left-8 top-10 w-56 h-24 text-amber-300/[0.14] animate-float-gym hidden sm:block"
        viewBox="0 0 260 100"
        fill="none"
        aria-hidden="true"
      >
        <rect x="20" y="46" width="220" height="8" rx="4" fill="currentColor" />
        <rect x="34" y="14" width="14" height="72" rx="5" fill="currentColor" />
        <rect x="52" y="22" width="10" height="56" rx="4" fill="currentColor" />
        <rect x="66" y="32" width="7" height="36" rx="3" fill="currentColor" />
        <rect x="212" y="14" width="14" height="72" rx="5" fill="currentColor" />
        <rect x="198" y="22" width="10" height="56" rx="4" fill="currentColor" />
        <rect x="187" y="32" width="7" height="36" rx="3" fill="currentColor" />
      </svg>

      {/* Gym Element 4: Floating Kettlebell (Bottom Right) */}
      <svg
        className="pointer-events-none absolute right-10 bottom-10 w-36 h-40 text-orange-300/[0.14] animate-float-gym-alt hidden sm:block"
        viewBox="0 0 120 140"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M38 48 V34 C38 20 48 12 60 12 C72 12 82 20 82 34 V48"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M22 86 C22 60 38 44 60 44 C82 44 98 60 98 86 C98 110 82 126 60 126 C38 126 22 110 22 86 Z"
          stroke="currentColor"
          strokeWidth="8"
          fill="currentColor"
          fillOpacity="0.22"
        />
        <circle cx="60" cy="86" r="14" stroke="currentColor" strokeWidth="3" />
      </svg>

      {/* Gym Element 5: Heavy Punching Bag (Top Center-Right) */}
      <svg
        className="pointer-events-none absolute right-[24%] top-2 w-24 h-44 text-amber-400/[0.10] animate-sway-bag hidden lg:block"
        viewBox="0 0 100 180"
        fill="none"
        aria-hidden="true"
      >
        <line x1="50" y1="0" x2="50" y2="28" stroke="currentColor" strokeWidth="3" strokeDasharray="4 3" />
        <line x1="36" y1="42" x2="50" y2="24" stroke="currentColor" strokeWidth="2.5" />
        <line x1="64" y1="42" x2="50" y2="24" stroke="currentColor" strokeWidth="2.5" />
        <rect x="28" y="42" width="44" height="110" rx="18" stroke="currentColor" strokeWidth="5" fill="currentColor" fillOpacity="0.14" />
        <line x1="28" y1="68" x2="72" y2="68" stroke="currentColor" strokeWidth="3" />
        <line x1="28" y1="128" x2="72" y2="128" stroke="currentColor" strokeWidth="3" />
      </svg>

      {/* Gym Element 6: Squat / Power Rack Silhouette (Bottom Center-Left) */}
      <svg
        className="pointer-events-none absolute left-[24%] bottom-4 w-44 h-44 text-zinc-300/[0.07] animate-float-gym hidden xl:block"
        viewBox="0 0 180 180"
        fill="none"
        aria-hidden="true"
      >
        <line x1="34" y1="20" x2="34" y2="165" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
        <line x1="146" y1="20" x2="146" y2="165" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
        <line x1="34" y1="26" x2="146" y2="26" stroke="currentColor" strokeWidth="6" />
        <line x1="20" y1="165" x2="160" y2="165" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
        {/* Loaded Barbell on Rack */}
        <line x1="10" y1="84" x2="170" y2="84" stroke="currentColor" strokeWidth="4" />
        <rect x="16" y="64" width="8" height="40" rx="3" fill="currentColor" />
        <rect x="156" y="64" width="8" height="40" rx="3" fill="currentColor" />
      </svg>

      {/* Gym Element 7: Hex Dumbbell Pair (Middle Right Edge) */}
      <svg
        className="pointer-events-none absolute right-6 top-1/2 -translate-y-1/2 w-28 h-28 text-amber-300/[0.11] animate-float-gym hidden md:block"
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden="true"
      >
        <g transform="rotate(-25 60 60)">
          <rect x="20" y="54" width="80" height="12" rx="4" fill="currentColor" />
          <polygon points="24,36 38,36 42,60 38,84 24,84 20,60" fill="currentColor" />
          <polygon points="82,36 96,36 100,60 96,84 82,84 78,60" fill="currentColor" />
        </g>
      </svg>

      {/* Gym Element 8: Floating Fitness Icons */}
      <Dumbbell
        className="pointer-events-none absolute left-[12%] bottom-[16%] h-20 w-20 text-amber-400/[0.10] -rotate-12 animate-float-gym-alt hidden md:block"
        aria-hidden="true"
      />
      <Flame
        className="pointer-events-none absolute right-[48%] top-8 h-14 w-14 text-orange-400/[0.11] animate-float-gym hidden md:block"
        aria-hidden="true"
      />
      <Timer
        className="pointer-events-none absolute left-[48%] bottom-8 h-14 w-14 text-amber-300/[0.10] animate-float-gym-alt hidden md:block"
        aria-hidden="true"
      />
      <Trophy
        className="pointer-events-none absolute left-[42%] top-12 h-12 w-12 text-amber-400/[0.09] rotate-12 animate-float-gym hidden lg:block"
        aria-hidden="true"
      />
      <HeartPulse
        className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 h-14 w-14 text-orange-400/[0.10] animate-pulse hidden md:block"
        aria-hidden="true"
      />
      <Zap
        className="pointer-events-none absolute right-[18%] bottom-[22%] h-12 w-12 text-amber-300/[0.09] -rotate-12 animate-float-gym hidden lg:block"
        aria-hidden="true"
      />

      {/* Animated Background ECG Heartbeat Pulse Line */}
      <svg
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 w-full h-40 opacity-30"
        viewBox="0 0 1200 160"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 80 L280 80 L310 80 L328 42 L346 122 L364 18 L382 138 L400 62 L416 80 L760 80 L790 80 L808 48 L826 115 L844 26 L862 130 L880 68 L896 80 L1200 80"
          stroke="url(#ironPulseBlackGrad)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-pulse-draw"
        />
        <defs>
          <linearGradient id="ironPulseBlackGrad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0" />
            <stop offset="30%" stopColor="#f59e0b" stopOpacity="0.85" />
            <stop offset="65%" stopColor="#ea580c" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      {/* Main Split Container */}
      <div className="relative z-10 w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left Athletic Brand & ERP Highlights Panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-center space-y-8 pr-4">
          <div className="animate-stagger-1 inline-flex w-fit items-center gap-2.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest text-amber-300">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500" />
            </span>
            IronPulse Gym ERP
          </div>

          <div className="animate-stagger-2 space-y-4">
            <h2 className="text-4xl xl:text-5xl font-extrabold tracking-tight leading-[1.1] text-white">
              Fuel Strength.{' '}
              <span className="bg-gradient-to-r from-amber-300 via-orange-400 to-amber-500 bg-clip-text text-transparent">
                Command Every Rep
              </span>{' '}
              &amp; Floor Metric.
            </h2>
            <p className="text-sm xl:text-base text-zinc-400 leading-relaxed max-w-lg">
              Built for high-energy fitness clubs — manage member check-ins, plans, trainers, and daily gym performance from one command center.
            </p>
          </div>

          {/* 3 Gym ERP Feature Cards */}
          <div className="space-y-3.5">
            <div className="animate-stagger-2 group flex items-center gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-4 backdrop-blur-md transition-all duration-300 hover:border-amber-500/45 hover:translate-x-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25 transition-transform duration-300 group-hover:scale-110">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Instant QR Floor Access</h3>
                <p className="text-xs text-zinc-400">Fast member check-ins, attendance logs &amp; active pass verification.</p>
              </div>
            </div>

            <div className="animate-stagger-3 group flex items-center gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-4 backdrop-blur-md transition-all duration-300 hover:border-orange-500/45 hover:translate-x-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-400 border border-orange-500/25 transition-transform duration-300 group-hover:scale-110">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Membership &amp; Revenue Control</h3>
                <p className="text-xs text-zinc-400">Automated renewals, invoices &amp; real-time financial pulse.</p>
              </div>
            </div>

            <div className="animate-stagger-4 group flex items-center gap-4 rounded-2xl border border-zinc-800/90 bg-zinc-950/85 p-4 backdrop-blur-md transition-all duration-300 hover:border-amber-500/45 hover:translate-x-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-amber-300 border border-zinc-700/80 transition-transform duration-300 group-hover:scale-110">
                <ShieldCheck className="h-5 w-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-white">Role-Based Gym Security</h3>
                <p className="text-xs text-zinc-400">Dedicated portals for admins, trainers, front desk &amp; members.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="relative w-full max-w-md rounded-3xl border border-zinc-800/90 bg-zinc-950/90 backdrop-blur-2xl p-7 sm:p-9 shadow-[0_24px_80px_-15px_rgba(0,0,0,0.95)] animate-fade-in-up overflow-hidden">
            {/* Top Golden-Orange Accent Beam */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-90" />

            {/* Brand Header */}
            <div className="mb-8 text-center">
              <div className="relative mx-auto mb-4 flex h-16 w-16 items-center justify-center">
                <div className="absolute inset-0 rounded-2xl bg-amber-500/25 blur-xl animate-pulse" />
                <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-orange-600 text-black shadow-[0_0_26px_-4px_rgba(245,158,11,0.55)] border border-amber-300/40 animate-float-gym">
                  <Dumbbell className="h-7 w-7 -rotate-12" />
                </div>
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-700 text-amber-400 shadow">
                  <Activity className="h-3.5 w-3.5 animate-pulse" />
                </span>
              </div>

              <h1 className="text-2xl font-extrabold tracking-tight text-white">
                IronPulse <span className="text-amber-400">Gym ERP</span>
              </h1>
              <p className="mt-1.5 text-sm text-zinc-400">
                Sign in to access your command center
              </p>
            </div>

            {/* Error Alert */}
            {error && (
              <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-orange-500/40 bg-orange-500/15 px-4 py-3 text-sm text-orange-200 animate-shake">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-orange-400" />
                <span>{error}</span>
              </div>
            )}

            {/* Login Form (No Quick Demo Access, No Registration link) */}
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label
                  htmlFor="email"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Email Address
                </label>
                <div className="relative group">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 transition-colors group-focus-within:text-amber-400" />
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 pl-10 pr-4 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-all duration-200 focus:border-amber-400 focus:bg-zinc-900 focus:ring-2 focus:ring-amber-400/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Password
                </label>
                <div className="relative group">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500 transition-colors group-focus-within:text-amber-400" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 pl-10 pr-11 py-3 text-sm text-white placeholder-zinc-500 outline-none transition-all duration-200 focus:border-amber-400 focus:bg-zinc-900 focus:ring-2 focus:ring-amber-400/20"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-zinc-500 hover:text-amber-300 transition-colors"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn-sheen group relative w-full overflow-hidden rounded-xl bg-gradient-to-r from-amber-500 via-orange-500 to-orange-600 px-4 py-3 text-sm font-bold text-black shadow-[0_10px_28px_-6px_rgba(245,158,11,0.45)] transition-all duration-200 hover:scale-[1.015] hover:from-amber-400 hover:to-orange-500 active:scale-[0.985] disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100"
              >
                <span className="sheen-bar pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/35 to-transparent -translate-x-full" />
                {loading ? (
                  <span className="relative inline-flex items-center justify-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                    Signing in...
                  </span>
                ) : (
                  <span className="relative inline-flex items-center justify-center gap-2">
                    Sign In
                    <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </span>
                )}
              </button>
            </form>

            {/* Footer */}
            <div className="mt-7 pt-5 border-t border-zinc-800/80 flex items-center justify-center gap-2 text-xs text-zinc-500">
              <ShieldCheck className="h-3.5 w-3.5 text-amber-400/80" />
              <span>Authorized Staff &amp; Members Only</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
