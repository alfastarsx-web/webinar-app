export function formatCount(n: number): string {
  return Math.round(n).toLocaleString('ru-RU');
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('uz-UZ', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tashkent',
  });
}

export function timeShort(iso: string): string {
  return new Date(iso).toLocaleTimeString('uz-UZ', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Tashkent',
  });
}

export const statusLabel: Record<string, string> = {
  draft: 'Qoralama',
  scheduled: 'Rejalashtirilgan',
  live: 'Jonli',
  ended: 'Yakunlangan',
};

export const statusColor: Record<string, string> = {
  draft: 'text-muted bg-white/5',
  scheduled: 'text-warning bg-warning/10',
  live: 'text-live bg-live/10',
  ended: 'text-muted bg-white/5',
};
