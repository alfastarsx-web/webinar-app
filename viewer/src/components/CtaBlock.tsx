import { useState } from 'react';
import { useStore } from '../store';
import type { CtaButtonDto } from '../types';
import { CtaFormModal } from './CtaFormModal';

export function CtaBlock() {
  const ctas = useStore((s) => s.ctas);
  const clickCta = useStore((s) => s.clickCta);
  const [done, setDone] = useState<Record<string, string>>({});
  const [formCta, setFormCta] = useState<CtaButtonDto | null>(null);

  if (!ctas.length) return null;

  async function handle(cta: CtaButtonDto) {
    if (done[cta.id]) return;
    if (cta.type === 'form') {
      setFormCta(cta);
      return;
    }
    const res = await clickCta(cta);
    if (res.type === 'link' && res.targetUrl) {
      window.open(res.targetUrl, '_blank', 'noopener');
    }
    if (res.type === 'deeplink' && res.deeplinkPath) {
      // Mobil ilova ko'prigi (TZ 2.6.3)
      const anyWin = window as any;
      if (anyWin.ReactNativeWebView) {
        anyWin.ReactNativeWebView.postMessage(JSON.stringify({ type: 'deeplink', path: res.deeplinkPath }));
      } else {
        window.location.href = res.deeplinkPath;
      }
    }
    setDone((d) => ({ ...d, [cta.id]: res.alreadyClicked ? '✓ Yuborilgan' : res.message ?? '✓ Yuborildi' }));
  }

  return (
    <>
      <div className="flex flex-col gap-2 px-4 py-3">
        {ctas.map((cta) => {
          const label = done[cta.id];
          const isDone = !!label;
          return (
            <button
              key={cta.id}
              onClick={() => handle(cta)}
              disabled={isDone}
              className={`relative w-full overflow-hidden rounded-2xl px-4 py-3.5 text-[15px] font-semibold transition active:scale-[0.98] ${
                isDone
                  ? 'glass-soft text-muted'
                  : 'animate-ctaAttn bg-gradient-to-r from-[#7c6cff] to-[#a855f7] text-white glass-hi'
              }`}
            >
              {!isDone && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 w-full origin-left animate-deplete bg-white/25"
                />
              )}
              <span className="relative z-10">{isDone ? label : cta.title}</span>
            </button>
          );
        })}
      </div>

      {formCta && (
        <CtaFormModal
          cta={formCta}
          onClose={() => setFormCta(null)}
          onSubmit={async (data) => {
            const res = await clickCta(formCta, data);
            setDone((d) => ({ ...d, [formCta.id]: res.message ?? '✓ Yuborildi' }));
            setFormCta(null);
          }}
        />
      )}
    </>
  );
}
