import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api, clearToken, getToken, setToken } from '../api/client';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: string;
  roleDisplayName: string;
  branchId: string | null;
  branchName: string;
  permissions: string[];
  memberId: string | null;
  trainerId: string | null;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  city: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  branches: Branch[];
  activeBranchId: string;
  setActiveBranchId: (id: string) => void;
  login: (email: string, password: string) => Promise<AuthUser>;
  loginWithToken: (token: string, user: AuthUser) => void;
  logout: () => void;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string>('ALL');

  const loadBranches = useCallback(async () => {
    // Single-gym mode: branches endpoint removed
    setBranches([]);
  }, []);

  useEffect(() => {
    const init = async () => {
      const token = getToken();
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const res = await api<AuthUser | { user: AuthUser }>('/api/auth/me');
        const me = 'user' in res && res.user ? res.user : (res as AuthUser);
        if (!me || !me.role) {
          throw new Error('Invalid user payload from /api/auth/me');
        }
        setUser(me);
        setActiveBranchId(
          me.role === 'SUPER_ADMIN' || me.role === 'GYM_OWNER' ? 'ALL' : me.branchId || 'ALL'
        );
        await loadBranches();
      } catch {
        clearToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [loadBranches]);

  const login = async (email: string, password: string) => {
    const data = await api<{ token?: string; user?: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (!data?.token || !data?.user) {
      throw new Error('Unexpected login response from server.');
    }
    setToken(data.token);
    setUser(data.user);
    setActiveBranchId(
      data.user.role === 'SUPER_ADMIN' || data.user.role === 'GYM_OWNER'
        ? 'ALL'
        : data.user.branchId || 'ALL'
    );
    await loadBranches();
    return data.user;
  };

  const loginWithToken = (token: string, u: AuthUser) => {
    setToken(token);
    setUser(u);
    loadBranches();
  };

  const logout = () => {
    clearToken();
    setUser(null);
    window.location.href = '/login';
  };

  const hasPermission = (perm: string) => {
    if (!user?.role) return false;
    if (user.role === 'SUPER_ADMIN') return true;
    return Array.isArray(user.permissions) && user.permissions.includes(perm);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, branches, activeBranchId, setActiveBranchId, login, loginWithToken, logout, hasPermission }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}