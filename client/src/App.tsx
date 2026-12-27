import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppShell } from './components/layout/AppShell';
import { LoadingState } from './components/ui';

import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { MembersPage } from './pages/MembersPage';
import { MemberDetailPage } from './pages/MemberDetailPage';
import { AttendancePage } from './pages/AttendancePage';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { MemberPortalPage } from './pages/MemberPortalPage';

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
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
