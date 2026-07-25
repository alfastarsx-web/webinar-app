import { API_BASE } from '../config';
import type { CtaButtonDto, CtaClickResult, WebinarState } from '../types';

let sessionToken: string | null = null;

export function setSessionToken(token: string): void {
  sessionToken = token;
}

async function req<T>(path: string, opts: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(sessionToken ? { 'x-viewer-token': sessionToken } : {}),
      ...(opts.headers ?? {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body?.message ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(Array.isArray(message) ? message.join(', ') : message);
  }
}

/** Mobil kirish tokenini sessiya tokeniga almashtiradi (TZ 4.6). */
export async function exchangeToken(entryToken: string, deviceType?: string) {
  return req<{ sessionToken: string; webinarId: string; viewer: { id: string; name: string } }>(
    '/auth/webview',
    { method: 'POST', body: JSON.stringify({ token: entryToken, deviceType }) },
  );
}

export const api = {
  getWebinar: (id: string) => req<WebinarState>(`/webinars/${id}`),
  getMessages: (id: string, beforeId?: string, limit = 50) => {
    const q = new URLSearchParams();
    if (beforeId) q.set('beforeId', beforeId);
    q.set('limit', String(limit));
    return req<{ items: any[]; pinned: any; hasMore: boolean }>(`/webinars/${id}/messages?${q}`);
  },
  getActiveCtas: (id: string) => req<CtaButtonDto[]>(`/webinars/${id}/cta`),
  getSlides: (id: string) =>
    req<{ deckId: string | null; currentSlideIndex: number; pages: { pageNumber: number; imageUrl: string }[] }>(
      `/webinars/${id}/slides`,
    ),
  clickCta: (id: string, ctaId: string, formData?: Record<string, unknown>) =>
    req<CtaClickResult>(`/webinars/${id}/cta/${ctaId}/click`, {
      method: 'POST',
      body: JSON.stringify({ formData }),
    }),
};
