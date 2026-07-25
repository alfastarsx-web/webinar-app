import { useEffect, useState } from 'react';
import { useStore } from '../store';

function useCountdown(target: string | null) {
  const [left, setLeft] = useState<number>(() =>
    target ? Math.max(0, new Date(target).getTime() - Date.now()) : 0,
  );
  useEffect(() => {
    if (!target) return;
    const t = setInterval(() => {
      setLeft(Math.max(0, new Date(target).getTime() - Date.now()));
    }, 1000);
    return () => clearInterval(t);
  }, [target]);
  return left;
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function WaitingScreen() {
  const webinar = useStore((s) => s.webinar)!;
  const ms = useCountdown(webinar.scheduledAt);

  const totalSec = Math.floor(ms / 1000);
  const days = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] text-muted">
        <span className="h-1.5 w-1.5 rounded-full bg-muted" /> Efir hali boshlanmadi
      </div>
      <h1 className="text-[20px] font-semibold leading-tight">{webinar.title}</h1>
      {webinar.speakerName && (
        <p className="mt-1 text-[13px] text-muted">{webinar.speakerName}</p>
      )}

      {webinar.scheduledAt && ms > 0 ? (
        <div className="mt-6 flex items-end gap-2 tabular-nums">
          {days > 0 && <TimeBox v={days} label="kun" />}
          <TimeBox v={h} label="soat" />
          <TimeBox v={m} label="daq" />
          <TimeBox v={s} label="son" />
        </div>
      ) : null}

      <p className="mt-6 text-[14px] text-muted">Efir tez orada boshlanadi</p>
    </div>
  );
}

function TimeBox({ v, label }: { v: number; label: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="min-w-[52px] rounded-xl bg-surface px-2 py-2 text-[24px] font-bold">
        {pad(v)}
      </div>
      <span className="mt-1 text-[10px] uppercase tracking-wide text-muted">{label}</span>
    </div>
  );
}
