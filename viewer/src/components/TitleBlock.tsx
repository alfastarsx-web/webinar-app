import { useStore } from '../store';
import { viewersLine } from '../lib/format';

export function TitleBlock() {
  const webinar = useStore((s) => s.webinar);
  const viewers = useStore((s) => s.viewers);
  const selfName = useStore((s) => s.viewerName);

  if (!webinar) return null;

  return (
    <div className="px-4 py-3 border-b border-border">
      <h1 className="text-[17px] font-semibold leading-tight">{webinar.title}</h1>
      {webinar.speakerName && (
        <p className="mt-1 text-[13px] text-muted">
          Spiker: <span className="text-white/90">{webinar.speakerName}</span>
          {webinar.speakerTitle ? `, ${webinar.speakerTitle}` : ''}
        </p>
      )}
      {viewers && (
        <p className="mt-2 text-[12px] text-muted animate-slideUp" key={viewers.names.join()}>
          <span aria-hidden>👀 </span>
          {viewersLine(viewers.total, viewers.names, selfName)}
        </p>
      )}
    </div>
  );
}
