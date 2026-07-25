import type { CtaButton, ChatBlock, ChatMessage, Webinar } from '../types';

const API_BASE = import.meta.env.VITE_API_BASE ?? '/api/v1';

let accessToken: string | null = null;
let refreshToken: string | null = localStorage.getItem('wa_refresh');
let onLogout: (() => void) | null = null;

export function setTokens(access: string, refresh: string) {
  accessToken = access;
  refreshToken = refresh;
  localStorage.setItem('wa_refresh', refresh);
}
export function clearTokens() {
  accessToken = null;
  refreshToken = null;
  localStorage.removeItem('wa_refresh');
}
export function getRefreshToken() {
  return refreshToken;
}
export function setAccessToken(t: string) {
  accessToken = t;
}
export function setOnLogout(fn: () => void) {
  onLogout = fn;
}
export function currentAccessToken() {
  return accessToken;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(Array.isArray(message) ? message.join(', ') : message);
  }
}

async function req<T>(path: string, opts: RequestInit = {}, retry = true): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...(opts.headers ?? {}),
    },
  });

  if (res.status === 401 && retry && refreshToken) {
    const ok = await tryRefresh();
    if (ok) return req<T>(path, opts, false);
    onLogout?.();
    throw new ApiError(401, 'Sessiya tugadi');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body?.message ?? res.statusText);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

async function tryRefresh(): Promise<boolean> {
  if (!refreshToken) return false;
  try {
    const res = await fetch(`${API_BASE}/admin/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    setTokens(data.accessToken, data.refreshToken);
    return true;
  } catch {
    return false;
  }
}

export const api = {
  login: (email: string, password: string) =>
    req<{ accessToken: string; refreshToken: string; user: any }>('/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => req<{ sub: string; email: string; role: string }>('/admin/auth/me'),
  logout: (rt: string) =>
    req('/admin/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken: rt }) }),

  listWebinars: (status?: string) =>
    req<{ items: Webinar[]; total: number }>(`/admin/webinars${status ? `?status=${status}` : ''}`),
  getWebinar: (id: string) => req<Webinar>(`/admin/webinars/${id}`),
  createWebinar: (data: Partial<Webinar> & { youtubeUrl?: string }) =>
    req<Webinar>('/admin/webinars', { method: 'POST', body: JSON.stringify(data) }),
  updateWebinar: (id: string, data: Record<string, unknown>) =>
    req<Webinar>(`/admin/webinars/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  startWebinar: (id: string) => req<Webinar>(`/admin/webinars/${id}/start`, { method: 'POST' }),
  endWebinar: (id: string) => req<Webinar>(`/admin/webinars/${id}/end`, { method: 'POST' }),
  deleteWebinar: (id: string) => req(`/admin/webinars/${id}`, { method: 'DELETE' }),

  chatHistory: (id: string, beforeId?: string) =>
    req<{ items: ChatMessage[]; pinned: ChatMessage | null; hasMore: boolean }>(
      `/admin/webinars/${id}/chat/messages${beforeId ? `?beforeId=${beforeId}` : ''}`,
    ),
  sendModerator: (id: string, text: string, replyToMessageId?: string) =>
    req(`/admin/webinars/${id}/chat/messages`, {
      method: 'POST',
      body: JSON.stringify({ text, replyToMessageId }),
    }),
  announce: (id: string, text: string) =>
    req(`/admin/webinars/${id}/chat/announce`, { method: 'POST', body: JSON.stringify({ text }) }),
  deleteMessage: (id: string, messageId: string) =>
    req(`/admin/webinars/${id}/chat/messages/${messageId}`, { method: 'DELETE' }),
  pinMessage: (id: string, messageId: string) =>
    req(`/admin/webinars/${id}/chat/messages/${messageId}/pin`, { method: 'POST' }),
  unpin: (id: string) => req(`/admin/webinars/${id}/chat/pin`, { method: 'DELETE' }),
  setChatMode: (id: string, mode: string, slowSeconds?: number) =>
    req(`/admin/webinars/${id}/chat/mode`, {
      method: 'POST',
      body: JSON.stringify({ mode, slowSeconds }),
    }),
  listBlocks: (id: string) => req<ChatBlock[]>(`/admin/webinars/${id}/chat/blocks`),
  blockUser: (id: string, userId: string, reason?: string) =>
    req(`/admin/webinars/${id}/chat/blocks`, {
      method: 'POST',
      body: JSON.stringify({ userId, reason }),
    }),
  unblockUser: (id: string, userId: string) =>
    req(`/admin/webinars/${id}/chat/blocks/${userId}`, { method: 'DELETE' }),

  listCtas: (id: string) => req<CtaButton[]>(`/admin/webinars/${id}/cta`),
  createCta: (id: string, data: Record<string, unknown>) =>
    req<CtaButton>(`/admin/webinars/${id}/cta`, { method: 'POST', body: JSON.stringify(data) }),
  toggleCta: (id: string, ctaId: string, isActive: boolean) =>
    req(`/admin/webinars/${id}/cta/${ctaId}/active`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive }),
    }),

  // ---- Hisobotlar (TZ 3.8) ----
  reportSummary: (id: string) => req<any>(`/admin/webinars/${id}/report/summary`),
  reportViewers: (id: string) => req<any[]>(`/admin/webinars/${id}/report/viewers`),
  reportLeads: (id: string) => req<any[]>(`/admin/webinars/${id}/report/leads`),
  updateLead: (leadId: string, data: { status?: string; note?: string }) =>
    req(`/admin/leads/${leadId}`, { method: 'PATCH', body: JSON.stringify(data) }),
  downloadReport: async (id: string, kind: 'viewers' | 'leads') => {
    const res = await fetch(`${API_BASE}/admin/webinars/${id}/report/${kind}?export=xlsx`, {
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });
    if (!res.ok) throw new ApiError(res.status, 'Eksport xatosi');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${kind === 'viewers' ? 'tomoshabinlar' : 'leadlar'}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  },

  // ---- Foydalanuvchilar (TZ 3.9) ----
  listUsers: () => req<any[]>('/admin/users'),
  createUser: (data: Record<string, unknown>) =>
    req('/admin/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: Record<string, unknown>) =>
    req(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteUser: (id: string) => req(`/admin/users/${id}`, { method: 'DELETE' }),

  // ---- Slaydlar (TZ 3.5) ----
  listDecks: (id: string) => req<any[]>(`/admin/webinars/${id}/decks`),
  getDeck: (id: string, deckId: string) => req<any>(`/admin/webinars/${id}/decks/${deckId}`),
  gotoSlide: (id: string, slideIndex: number, deckId?: string) =>
    req(`/admin/webinars/${id}/slide`, { method: 'POST', body: JSON.stringify({ slideIndex, deckId }) }),
  uploadDeck: async (id: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`${API_BASE}/admin/webinars/${id}/decks`, {
      method: 'POST',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
      body: fd,
    });
    if (!res.ok) throw new ApiError(res.status, 'Yuklash xatosi');
    return res.json();
  },

  // ---- Sozlamalar ----
  getSettings: () => req<{ webhookUrl: string | null }>('/admin/settings'),
  updateSettings: (data: { webhookUrl?: string }) =>
    req('/admin/settings', { method: 'PATCH', body: JSON.stringify(data) }),
};

export function currentApiBase() {
  return API_BASE;
}
