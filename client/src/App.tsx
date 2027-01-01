import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui';

const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const MembersPage = lazy(() => import('./pages/MembersPage').then((m) => ({ default: m.MembersPage })));
const MemberDetailPage = lazy(() => import('./pages/MemberDetailPage').then((m) => ({ default: m.MemberDetailPage })));
const AttendancePage = lazy(() => import('./pages/AttendancePage').then((m) => ({ default: m.AttendancePage })));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const MemberPortalPage = lazy(() => import('./pages/MemberPortalPage').then((m) => ({ default: m.MemberPortalPage })));

function Protected({ children, perm }: { children: React.ReactNode; perm?: string }) {
  const { user, loading, hasPermission } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState text="Initializing IronPulse ERP..." />;
  if (!user) {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?next=${next}`} replace />;
  }
  if (perm && !hasPermission(perm)) {
    return (
      <AppShell>
        <div className="card p-10 text-center max-w-md mx-auto mt-10">
          <h2 className="text-xl font-bold text-red-500">Access Restricted</h2>
          <p className="text-sm text-zinc-400 mt-2">
            Your role ({user.roleDisplayName}) does not have permission to view this module.
          </p>
        </div>
      </AppShell>
    );
  }
  return <AppShell>{children}</AppShell>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <LoadingState />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'MEMBER') return <Navigate to="/portal" replace />;
  return (
    <AppShell>
      <DashboardPage />
    </AppShell>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<LoadingState text="Loading module..." />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/portal" element={<Protected><MemberPortalPage /></Protected>} />
                <Route path="/members" element={<Protected perm="members.read"><MembersPage /></Protected>} />
                <Route path="/members/:id" element={<Protected perm="members.read"><MemberDetailPage /></Protected>} />
                <Route path="/attendance" element={<Protected perm="attendance.read"><AttendancePage /></Protected>} />
                <Route path="/notifications" element={<Protected perm="notifications.read"><NotificationsPage /></Protected>} />
                <Route path="/settings" element={<Protected perm="settings.read"><SettingsPage /></Protected>} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
