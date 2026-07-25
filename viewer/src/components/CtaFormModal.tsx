import { useState } from 'react';
import type { CtaButtonDto, FormField } from '../types';

interface Props {
  cta: CtaButtonDto;
  onClose: () => void;
  onSubmit: (data: Record<string, unknown>) => void | Promise<void>;
}

const DEFAULT_FIELDS: FormField[] = [
  { name: 'comment', label: 'Izoh', type: 'text' },
  { name: 'city', label: 'Shahar', type: 'text' },
];

/** form turidagi CTA uchun modal (TZ 2.6.2). Maydonlar admin paneldan sozlanadi. */
export function CtaFormModal({ cta, onClose, onSubmit }: Props) {
  const fields = cta.formSchema && cta.formSchema.length ? cta.formSchema : DEFAULT_FIELDS;
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-t-2xl bg-surface p-5 pb-8 animate-slideUp"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-border" />
        <h3 className="mb-3 text-[16px] font-semibold">{cta.title}</h3>
        <div className="flex flex-col gap-3">
          {fields.map((f) => (
            <label key={f.name} className="flex flex-col gap-1">
              <span className="text-[12px] text-muted">{f.label}</span>
              <input
                type={f.type ?? 'text'}
                className="rounded-lg border border-border bg-surface2 px-3 py-2.5 text-[15px] outline-none focus:border-primary"
                value={values[f.name] ?? ''}
                onChange={(e) => setValues((v) => ({ ...v, [f.name]: e.target.value }))}
              />
            </label>
          ))}
        </div>
        <button
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            await onSubmit(values);
          }}
          className="mt-4 w-full rounded-xl bg-primary py-3 text-[15px] font-semibold text-white hover:bg-primaryHover disabled:opacity-60"
        >
          {busy ? 'Yuborilmoqda…' : 'Yuborish'}
        </button>
      </div>
    </div>
  );
}
