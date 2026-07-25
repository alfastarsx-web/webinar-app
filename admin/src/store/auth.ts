import { create } from 'zustand';
import type { AdminUser } from '../types';
import {
  api,
  clearTokens,
  getRefreshToken,
  setAccessToken,
  setOnLogout,
  setTokens,
} from '../lib/api';

type AuthStatus = 'checking' | 'authed' | 'guest' | 'demo';

interface AuthState {
  status: AuthStatus;
  user: AdminUser | null;
  error: string | null;
  loading: boolean;
  init: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  enterDemo: () => void;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  status: 'checking',
  user: null,
  error: null,
  loading: false,

  async init() {
    setOnLogout(() => {
      clearTokens();
      set({ status: 'guest', user: null });
    });
    const rt = getRefreshToken();
    if (!rt) {
      set({ status: 'guest' });
      return;
    }
    try {
      // refresh orqali access olamiz
      const res = await fetch(`${import.meta.env.VITE_API_BASE ?? '/api/v1'}/admin/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: rt }),
      });
      if (!res.ok) throw new Error('refresh failed');
      const data = await res.json();
      setTokens(data.accessToken, data.refreshToken);
      const me = await api.me();
      set({
        status: 'authed',
        user: { id: me.sub, email: me.email, fullName: null, role: me.role as AdminUser['role'] },
      });
    } catch {
      clearTokens();
      set({ status: 'guest' });
    }
  },

  async login(email, password) {
    set({ loading: true, error: null });
    try {
      const res = await api.login(email, password);
      setTokens(res.accessToken, res.refreshToken);
      set({ status: 'authed', user: res.user, loading: false });
    } catch (e) {
      set({ loading: false, error: (e as Error).message });
    }
  },

  enterDemo() {
    set({
      status: 'demo',
      user: { id: 'demo', email: 'demo@webinar.uz', fullName: 'Demo Admin', role: 'admin' },
    });
  },

  async logout() {
    const rt = getRefreshToken();
    if (rt) await api.logout(rt).catch(() => {});
    clearTokens();
    set({ status: 'guest', user: null });
  },
}));
