import { useLive } from '../../store/live';
import { formatCount } from '../../lib/format';

function Stat({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg glass-soft px-3 py-2.5">
      <span className="text-[12px] text-muted">{label}</span>
      <span className={`text-[15px] font-semibold tabular-nums ${accent ?? ''}`}>{value}</span>
    </div>
  );
}

export function StatsColumn() {
  const stats = useLive((s) => s.stats);
  const webinar = useLive((s) => s.webinar)!;

  const real = stats?.real ?? 0;
  const extra = stats?.extra ?? webinar.viewersExtra;
  const total = stats?.total ?? real + extra;

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto thin-scroll">
      <div className="card p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Tomoshabinlar</div>
        <div className="flex flex-col gap-1.5">
          <Stat label="Real onlayn" value={formatCount(real)} accent="text-success" />
          <Stat label="Qo‘shimcha" value={formatCount(extra)} />
          <div className="flex items-center justify-between rounded-lg bg-primary/15 px-3 py-2.5">
            <span className="text-[12px] text-primary">Jami ko‘rinadi</span>
            <span className="text-[17px] font-bold tabular-nums text-primary">{formatCount(total)}</span>
          </div>
        </div>
      </div>

      <div className="card p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Konversiya</div>
        <div className="flex flex-col gap-1.5">
          <Stat label="CTA bosilgan" value={formatCount(stats?.ctaClicks ?? 0)} />
          <Stat label="Leadlar" value={formatCount(stats?.leads ?? 0)} accent="text-warning" />
          <Stat label="Chat xabarlari" value={formatCount(stats?.messages ?? 0)} />
        </div>
      </div>

      <div className="card p-3">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">Onlayn ro‘yxat</div>
        <p className="text-[12px] text-muted">
          Jonli tomoshabinlar ro‘yxati va hisobotlar 5-bosqichda (loglar/leadlar/eksport) qo‘shiladi.
        </p>
      </div>
    </div>
  );
}
