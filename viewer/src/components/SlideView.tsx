interface Props {
  imageUrl: string | null;
  index: number;
  total?: number;
}

/**
 * Sinxron slayd (TZ 2.3). Rasm serverdan keladi (deck sahifasi).
 * Slaydlarni to'liq boshqarish 4-bosqichda (PDF konvertatsiya) ulanadi.
 */
export function SlideView({ imageUrl, index, total }: Props) {
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-surface">
      {imageUrl ? (
        <img src={imageUrl} alt={`Slayd ${index + 1}`} className="max-h-full max-w-full object-contain" />
      ) : (
        <div className="flex flex-col items-center gap-2 text-muted">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="14" rx="2" />
            <path d="M3 18l5-5 4 3 3-4 6 6" />
          </svg>
          <span className="text-xs">Slayd tez orada</span>
        </div>
      )}
      {total ? (
        <div className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[11px] tabular-nums text-white">
          {index + 1} / {total}
        </div>
      ) : null}
    </div>
  );
}
