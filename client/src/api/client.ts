/// <reference types="vite/client" />

const TOKEN_KEY = 'ironpulse_token';
const API_BASE = (import.meta.env.VITE_API_URL || 'https://ironpulse-gym-erp-api.onrender.com')
  .replace(/\/api\/?$/, '')
  .replace(/\/$/, '');

function resolveUrl(path: string) {
  return path.startsWith('http') ? path : `${API_BASE}${path}`;
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  details?: Array<{ field: string; message: string }>;
  constructor(message: string, status: number, details?: Array<{ field: string; message: string }>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export async function api<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers: Record<string, string> = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...((options.headers as Record<string, string>) || {}),
  };

  const res = await fetch(resolveUrl(path), { ...options, headers });

  if (res.status === 401 && !path.includes('/auth/login')) {
    clearToken();
    if (window.location.pathname !== '/login' && window.location.pathname !== '/register') {
      window.location.href = '/login';
    }
  }

  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    if (contentType.includes('application/json')) {
      const err = await res.json();
      const detailMsg = err.details?.length
        ? `: ${err.details.map((d: any) => `${d.field} ${d.message}`).join(', ')}`
        : '';
      throw new ApiError((err.error || 'Request failed') + detailMsg, res.status, err.details);
    }
    throw new ApiError(await res.text(), res.status);
  }

  if (contentType.includes('application/json')) {
    return res.json();
  }
  return (await res.text()) as unknown as T;
}

export async function apiDownload(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(resolveUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new ApiError('Export failed', res.status);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}