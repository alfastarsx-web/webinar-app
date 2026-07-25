import { useStore } from '../store';
import { formatCount } from '../lib/format';

export function StatusBar() {
  const status = useStore((s) => s.webinar?.status);
  const total = useStore((s) => s.viewers?.total ?? 0);
  const connection = useStore((s) => s.connection);

  const isLive = status === 'live';

  return (
    <div className="sticky top-0 z-30 flex items-center justify-between bg-bg/90 px-4 py-2.5 backdrop-blur border-b border-border no-select">
      <div className="flex items-center gap-2">
        <span
          className={`inline-block h-2 w-2 rounded-full ${
            isLive ? 'bg-live animate-pulseLive' : 'bg-muted'
          }`}
        />
        <span className="text-[13px] font-semibold tracking-wide">
          {isLive ? 'JONLI EFIR' : status === 'ended' ? 'YAKUNLANDI' : 'TEZ ORADA'}
        </span>
        {connection === 'reconnecting' && (
          <span className="text-[11px] text-muted">• ulanmoqda…</span>
        )}
        {connection === 'demo' && (
          <span className="text-[11px] text-primary">• demo</span>
        )}
      </div>
      <div className="flex items-center gap-1.5 text-[13px] text-muted">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
          <circle cx="12" cy="12" r="7" opacity="0.5" />
          <circle cx="12" cy="12" r="3" />
        </svg>
        <span className="tabular-nums font-medium text-white">{formatCount(total)}</span>
        <span>kishi</span>
      </div>
    </div>
  );
}
