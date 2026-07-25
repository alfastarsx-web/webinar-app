/** Yuklanish holati — bo'sh oq ekran bo'lmasligi uchun (TZ 2.7.2). */
export function Skeleton() {
  return (
    <div className="flex h-full flex-col">
      <div className="h-10 border-b border-border bg-surface/50" />
      <div className="aspect-video w-full animate-pulse bg-surface" />
      <div className="space-y-2 p-4">
        <div className="h-4 w-3/4 animate-pulse rounded bg-surface" />
        <div className="h-3 w-1/2 animate-pulse rounded bg-surface" />
      </div>
      <div className="flex-1 space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-3 animate-pulse rounded bg-surface" style={{ width: `${50 + ((i * 13) % 45)}%` }} />
        ))}
      </div>
    </div>
  );
}
