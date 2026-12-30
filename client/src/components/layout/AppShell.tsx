import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  QrCode,
  Dumbbell,
  Bell,
  Settings,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  FileCode2,
  Sparkles,
  Loader2,
  ChevronRight,
} from 'lucide-react';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../ui';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, perm: 'dashboard.read' },
  { to: '/members', label: 'Members', icon: Users, perm: 'members.read' },
  { to: '/attendance', label: 'Attendance & QR', icon: QrCode, perm: 'attendance.read' },
  { to: '/notifications', label: 'Alerts & Feedbacks', icon: Bell, perm: 'notifications.read' },
  { to: '/settings', label: 'Settings & RBAC', icon: Settings, perm: 'settings.read' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout, hasPermission } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showDocs, setShowDocs] = useState(false);
  const [docsSpec, setDocsSpec] = useState<any>(null);
  const [docsLoading, setDocsLoading] = useState(false);
  const location = useLocation();

  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const visibleItems =
    user?.role === 'MEMBER'
      ? [{ to: '/portal', label: 'My Member Portal', icon: Sparkles, perm: 'portal.access' }]
      : NAV_ITEMS.filter((item) => hasPermission(item.perm));

  const currentNav = visibleItems.find((item) =>
    item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  );

  const openApiDocs = async () => {
    setShowDocs(true);
    if (docsSpec) return;
    setDocsLoading(true);
    try {
      const spec = await api<any>('/api/openapi.json');
      setDocsSpec(spec);
    } catch (err: any) {
      toast(err.message || 'Unable to load API documentation.', 'error');
      setShowDocs(false);
    } finally {
      setDocsLoading(false);
    }
  };

  const docPaths = docsSpec?.paths ? Object.entries(docsSpec.paths) : [];

  return (
    <div className="relative min-h-screen flex bg-slate-50 dark:bg-[#08080c] text-slate-900 dark:text-zinc-100">
      {/* Subtle Ambient Background Mesh */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden no-print" aria-hidden="true">
        <div className="absolute -top-40 right-1/4 h-96 w-96 rounded-full bg-red-500/[0.04] dark:bg-red-500/[0.05] blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-96 w-96 rounded-full bg-indigo-500/[0.04] dark:bg-indigo-500/[0.05] blur-[120px]" />
      </div>

      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden no-print"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`no-print fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-white/90 dark:bg-[#0d0d13]/95 backdrop-blur-xl border-r border-slate-200/80 dark:border-zinc-800/80 flex flex-col transition-transform duration-300 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200/80 dark:border-zinc-800/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-red-500 via-red-600 to-rose-700 flex items-center justify-center shadow-[0_6px_18px_-4px_rgba(239,68,68,0.5)] border border-white/15">
              <Dumbbell className="w-5 h-5 text-white -rotate-12" />
            </div>
            <div>
              <p className="text-sm font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                IRON<span className="text-red-500">PULSE</span>
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-400 dark:text-zinc-500 mt-1">
                Gym ERP Suite
              </p>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-zinc-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-zinc-500">
            Navigation
          </p>
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-red-500/15 via-red-500/10 to-transparent text-red-600 dark:text-red-400 border border-red-500/25 shadow-sm'
                    : 'text-slate-600 dark:text-zinc-400 hover:bg-slate-100/90 dark:hover:bg-zinc-800/60 hover:text-slate-900 dark:hover:text-white border border-transparent'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-red-500" />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-transform duration-200 ${
                    active ? 'scale-105' : 'group-hover:scale-105'
                  }`}
                />
                <span className="truncate flex-1">{item.label}</span>
                {active && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200/80 dark:border-zinc-800/80 space-y-2">
          {isSuperAdmin && (
            <button
              type="button"
              onClick={openApiDocs}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60 transition"
            >
              <span>API Docs (OpenAPI)</span>
              <FileCode2 className="w-3.5 h-3.5 text-red-500" />
            </button>
          )}
          <div className="flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl bg-slate-100/90 dark:bg-zinc-900/90 border border-slate-200/60 dark:border-zinc-800/80">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500/25 to-rose-500/20 border border-red-500/30 flex items-center justify-center text-xs font-bold text-red-600 dark:text-red-400 shrink-0">
              {user?.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold truncate text-slate-900 dark:text-white">
                {user?.fullName}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400 truncate">
                {user?.roleDisplayName}
              </p>
            </div>
            <button
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg hover:bg-red-500/15 text-slate-500 hover:text-red-500 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative z-10 flex-1 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 px-4 sm:px-6 bg-white/80 dark:bg-[#08080c]/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-zinc-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-zinc-800 transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
              {currentNav && (
                <span className="hidden sm:inline text-xs font-medium text-slate-500 dark:text-zinc-400">
                  / {currentNav.label}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => toggleTheme(e)}
              className="group relative inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 hover:bg-slate-100 dark:hover:bg-zinc-800/90 transition-all duration-200 shadow-sm hover:scale-[1.03] active:scale-95"
              title={theme === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              <span className="relative flex h-4 w-4 items-center justify-center overflow-hidden">
                <Sun
                  className={`w-4 h-4 text-amber-400 absolute transition-all duration-500 ease-out ${
                    theme === 'dark'
                      ? 'rotate-0 scale-100 opacity-100'
                      : 'rotate-90 scale-0 opacity-0'
                  }`}
                />
                <Moon
                  className={`w-4 h-4 text-indigo-600 absolute transition-all duration-500 ease-out ${
                    theme === 'light'
                      ? 'rotate-0 scale-100 opacity-100'
                      : '-rotate-90 scale-0 opacity-0'
                  }`}
                />
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300 hidden sm:inline">
                {theme === 'dark' ? 'Dark' : 'Light'}
              </span>
            </button>
          </div>
        </header>

        <main key={location.pathname} className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto animate-fade-in-up">
          {children}
        </main>
      </div>

      {/* Super Admin Only API Docs Viewer */}
      {isSuperAdmin && (
        <Modal
          open={showDocs}
          onClose={() => setShowDocs(false)}
          title="Swagger / OpenAPI Documentation (Super Admin)"
          size="lg"
        >
          {docsLoading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-sm text-slate-500 dark:text-zinc-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading OpenAPI specification...
            </div>
          ) : docsSpec ? (
            <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">
              <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-xs">
                <p className="font-bold text-slate-900 dark:text-white">
                  {docsSpec.info?.title}{' '}
                  <span className="text-red-500">v{docsSpec.info?.version}</span>
                </p>
                <p className="text-slate-500 dark:text-zinc-400 mt-1">{docsSpec.info?.description}</p>
              </div>
              <div className="space-y-2">
                {docPaths.map(([routePath, methods]: [string, any]) => (
                  <div
                    key={routePath}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-900/70 border border-slate-200 dark:border-zinc-800"
                  >
                    <p className="font-mono text-xs font-semibold text-slate-900 dark:text-white">
                      {routePath}
                    </p>
                    <div className="mt-2 space-y-1">
                      {Object.entries(methods).map(([method, info]: [string, any]) => (
                        <div key={method} className="flex items-center gap-2 text-xs">
                          <span className="px-2 py-0.5 rounded font-mono uppercase text-[10px] font-bold bg-red-500/15 text-red-600 dark:text-red-400">
                            {method}
                          </span>
                          <span className="text-slate-600 dark:text-zinc-300">
                            {info?.summary || 'Endpoint'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </Modal>
      )}
    </div>
  );
}
