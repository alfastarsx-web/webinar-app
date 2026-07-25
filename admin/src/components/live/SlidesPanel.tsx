import { useRef, useState } from 'react';
import { useLive } from '../../store/live';

export function SlidesPanel() {
  const decks = useLive((s) => s.decks);
  const activeDeck = useLive((s) => s.activeDeck);
  const pages = useLive((s) => s.slidePages);
  const slideIndex = useLive((s) => s.slideIndex);
  const uploadDeck = useLive((s) => s.uploadDeck);
  const gotoSlide = useLive((s) => s.gotoSlide);
  const selectDeck = useLive((s) => s.selectDeck);

  const fileRef = useRef<HTMLInputElement>(null);
  const [grid, setGrid] = useState(false);
  const [uploading, setUploading] = useState(false);

  const processing = decks.find((d) => d.processingStatus === 'processing' || d.processingStatus === 'pending');
  const total = pages.length;

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      alert('Faqat PDF fayl');
      return;
    }
    setUploading(true);
    await uploadDeck(file);
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div className="card p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Slaydlar</span>
        {total > 0 && (
          <button className="text-[11px] text-primary hover:underline" onClick={() => setGrid((g) => !g)}>
            {grid ? 'Yopish' : '⊞ Grid'}
          </button>
        )}
      </div>

      {total > 0 ? (
        <>
          <div className="mb-2 overflow-hidden rounded-lg border border-white/10 bg-black">
            <img src={pages[slideIndex]?.imageUrl} alt={`Slayd ${slideIndex + 1}`} className="aspect-video w-full object-contain" />
          </div>
          <div className="flex items-center justify-between rounded-lg glass-soft px-2 py-1.5">
            <button className="btn-ghost !px-2.5 !py-1" onClick={() => gotoSlide(slideIndex - 1)} disabled={slideIndex <= 0}>◀</button>
            <span className="text-[13px] tabular-nums">{slideIndex + 1} <span className="text-muted">/ {total}</span></span>
            <button className="btn-ghost !px-2.5 !py-1" onClick={() => gotoSlide(slideIndex + 1)} disabled={slideIndex >= total - 1}>▶</button>
          </div>

          {grid && (
            <div className="mt-2 grid max-h-52 grid-cols-3 gap-1.5 overflow-y-auto thin-scroll">
              {pages.map((p, i) => (
                <button
                  key={p.pageNumber}
                  onClick={() => gotoSlide(i)}
                  className={`overflow-hidden rounded border ${i === slideIndex ? 'border-primary' : 'border-white/10'}`}
                >
                  <img src={p.imageUrl} alt={`${i + 1}`} className="aspect-video w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-[12px] text-muted">Prezentatsiya yuklanmagan.</p>
      )}

      {processing && (
        <div className="mt-2 text-[11px] text-warning">
          Qayta ishlanmoqda: {processing.processedPages}/{processing.pageCount || '…'}
        </div>
      )}

      {decks.length > 1 && (
        <select
          className="input mt-2 !py-1.5 text-[12px]"
          value={activeDeck?.id ?? ''}
          onChange={(e) => selectDeck(e.target.value)}
        >
          {decks.map((d) => (
            <option key={d.id} value={d.id}>{d.originalFilename} ({d.pageCount})</option>
          ))}
        </select>
      )}

      <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={onFile} />
      <button className="btn-ghost mt-2 w-full text-[12px]" onClick={() => fileRef.current?.click()} disabled={uploading}>
        {uploading ? 'Yuklanmoqda…' : '⬆ PDF yuklash (50MB, 200 sahifa)'}
      </button>
    </div>
  );
}
