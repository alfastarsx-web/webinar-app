/**
 * WebView kirish nuqtasi (TZ 4.6):
 *   https://webinar.domen.uz/w/{webinarId}?token=<JWT>
 * Sahifa yuklangach token manzil satridan olib tashlanadi (history.replaceState).
 */

export const API_BASE = import.meta.env.VITE_API_BASE ?? '/api/v1';

interface Entry {
  webinarId: string | null;
  entryToken: string | null;
}

export function readEntry(): Entry {
  const url = new URL(window.location.href);

  // webinarId: /w/{id} yo'lidan yoki ?w= paramidan
  let webinarId: string | null = null;
  const match = url.pathname.match(/\/w\/([^/]+)/);
  if (match) webinarId = decodeURIComponent(match[1]);
  if (!webinarId) webinarId = url.searchParams.get('w');

  const entryToken = url.searchParams.get('token');

  return { webinarId, entryToken };
}

/** Tokenni manzil satridan xavfsiz olib tashlash (TZ 4.6). */
export function stripTokenFromUrl(): void {
  const url = new URL(window.location.href);
  if (url.searchParams.has('token')) {
    url.searchParams.delete('token');
    window.history.replaceState({}, '', url.toString());
  }
}

/** Demo/preview rejimi: token yo'q yoki backend ulanmagan bo'lsa. */
export function isDemoMode(entry: Entry): boolean {
  return !entry.entryToken;
}
