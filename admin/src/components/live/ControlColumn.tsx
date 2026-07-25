import { useState } from 'react';
import { useLive } from '../../store/live';
import type { ChatMode, ViewMode } from '../../types';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="card p-3">
      <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{title}</div>
      {children}
    </div>
  );
}

const VIEW_MODES: { v: ViewMode; label: string }[] = [
  { v: 'video', label: 'Video' },
  { v: 'slide', label: 'Slayd' },
  { v: 'split', label: 'Split' },
];

const CHAT_MODES: { v: ChatMode; label: string }[] = [
  { v: 'open', label: 'Ochiq' },
  { v: 'slow', label: 'Sekin' },
  { v: 'readonly', label: 'Faqat o‘qish' },
  { v: 'disabled', label: 'O‘chirilgan' },
];

export function ControlColumn() {
  const webinar = useLive((s) => s.webinar)!;
  const ctas = useLive((s) => s.ctas);
  const setViewMode = useLive((s) => s.setViewMode);
  const setChatMode = useLive((s) => s.setChatMode);
  const setExtra = useLive((s) => s.setExtra);
  const toggleCta = useLive((s) => s.toggleCta);

  const [extra, setExtraLocal] = useState(String(webinar.viewersExtra));

  return (
    <div className="flex min-h-0 flex-col gap-3 overflow-y-auto thin-scroll pr-1">
      {/* Slaydlar (TZ 3.5) */}
      <Section title="Slaydlar">
        <div className="flex items-center justify-between rounded-lg glass-soft px-3 py-2">
          <button className="btn-ghost !px-2.5 !py-1">◀</button>
          <span className="text-[13px] tabular-nums">
            {webinar.currentSlideIndex + 1} <span className="text-muted">/ 34</span>
          </span>
          <button className="btn-ghost !px-2.5 !py-1">▶</button>
        </div>
        <button className="btn-ghost mt-2 w-full text-[12px]">⊞ Grid ko‘rinish · PDF yuklash</button>
        <p className="mt-1.5 text-[11px] text-muted">Prezentatsiya konvertatsiyasi keyingi bosqichda ulanadi.</p>
      </Section>

      {/* Ko'rinish rejimi (TZ 2.3.4) */}
      <Section title="Ko‘rinish">
        <div className="grid grid-cols-3 gap-1.5">
          {VIEW_MODES.map((m) => (
            <button
              key={m.v}
              onClick={() => setViewMode(m.v)}
              className={`rounded-lg py-2 text-[12px] font-medium transition ${
                webinar.viewMode === m.v ? 'bg-primary text-white' : 'glass-soft text-white/80'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Section>

      {/* Tomoshabinlar (TZ 3.7) */}
      <Section title="Tomoshabinlar soni">
        <label className="label">Qo‘shimcha son</label>
        <div className="flex gap-2">
          <input
            className="input"
            type="number"
            min={0}
            value={extra}
            onChange={(e) => setExtraLocal(e.target.value)}
          />
          <button className="btn-primary shrink-0" onClick={() => setExtra(Number(extra) || 0)}>
            Saqlash
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-muted">
          Ko‘rinadigan son = real onlayn + qo‘shimcha.
        </p>
      </Section>

      {/* CTA (TZ 2.6) */}
      <Section title="CTA tugmalari">
        <div className="flex flex-col gap-1.5">
          {ctas.length === 0 && <div className="text-[12px] text-muted">CTA yo‘q</div>}
          {ctas.map((c) => (
            <label key={c.id} className="flex items-center gap-2 rounded-lg glass-soft px-2.5 py-2">
              <input
                type="checkbox"
                checked={c.isActive}
                onChange={(e) => toggleCta(c.id, e.target.checked)}
              />
              <span className="min-w-0 flex-1 truncate text-[12px]">{c.title}</span>
              <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-muted">{c.type}</span>
            </label>
          ))}
        </div>
      </Section>

      {/* Chat rejimi (TZ 2.4.5) */}
      <Section title="Chat rejimi">
        <div className="grid grid-cols-2 gap-1.5">
          {CHAT_MODES.map((m) => (
            <button
              key={m.v}
              onClick={() => setChatMode(m.v)}
              className={`rounded-lg py-2 text-[12px] font-medium transition ${
                webinar.chatMode === m.v ? 'bg-primary text-white' : 'glass-soft text-white/80'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}
