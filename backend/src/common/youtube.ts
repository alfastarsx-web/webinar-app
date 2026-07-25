/**
 * YouTube havolasidan videoId ajratib oladi (TZ 2.2.2). Qo'llab-quvvatlanadigan formatlar:
 *   https://www.youtube.com/watch?v=VIDEO_ID
 *   https://youtu.be/VIDEO_ID
 *   https://www.youtube.com/live/VIDEO_ID
 *   https://www.youtube.com/embed/VIDEO_ID
 *   VIDEO_ID (to'g'ridan-to'g'ri)
 */
export function extractYoutubeVideoId(input: string | null | undefined): string | null {
  if (!input) return null;
  const raw = input.trim();
  if (!raw) return null;

  // To'g'ridan-to'g'ri ID (11 belgi, YouTube standarti)
  if (/^[A-Za-z0-9_-]{11}$/.test(raw)) return raw;

  try {
    const url = new URL(raw.includes('://') ? raw : `https://${raw}`);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return isValidId(id) ? id : null;
    }

    if (host.endsWith('youtube.com')) {
      const v = url.searchParams.get('v');
      if (v && isValidId(v)) return v;

      const parts = url.pathname.split('/').filter(Boolean);
      const idx = parts.findIndex((p) => p === 'live' || p === 'embed' || p === 'shorts');
      if (idx !== -1 && parts[idx + 1] && isValidId(parts[idx + 1])) {
        return parts[idx + 1];
      }
    }
  } catch {
    // URL emas — pastda null qaytadi
  }
  return null;
}

function isValidId(id: string): boolean {
  return /^[A-Za-z0-9_-]{11}$/.test(id);
}
