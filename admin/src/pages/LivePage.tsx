import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { useLive } from '../store/live';
import { statusColor, statusLabel } from '../lib/format';
import { ControlColumn } from '../components/live/ControlColumn';
import { ChatColumn } from '../components/live/ChatColumn';
import { StatsColumn } from '../components/live/StatsColumn';

export function LivePage() {
  const { id } = useParams<{ id: string }>();
  const isDemo = useAuth((s) => s.status === 'demo');
  const navigate = useNavigate();

  const load = useLive((s) => s.load);
  const cleanup = useLive((s) => s.cleanup);
  const webinar = useLive((s) => s.webinar);
  const connection = useLive((s) => s.connection);
  const start = useLive((s) => s.start);
  const end = useLive((s) => s.end);

  useEffect(() => {
    if (id) load(id, isDemo);
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isDemo]);

  if (!webinar) {
    return <div className="grid h-full place-items-center text-muted">Yuklanmoqda…</div>;
  }

  return (
    <div className="flex h-full flex-col">
      {/* Boshqaruv sarlavhasi */}
      <div className="glass-bar flex items-center justify-between border-b border-white/5 px-5 py-2.5">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/')} className="btn-ghost !px-2.5 !py-1.5" title="Orqaga">←</button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="max-w-[420px] truncate text-[15px] font-semibold">{webinar.title}</h1>
              <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${statusColor[webinar.status]}`}>
                {webinar.status === 'live' && <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulseLive" />}
                {statusLabel[webinar.status]}
              </span>
            </div>
            <div className="text-[11px] text-muted">
              {connection === 'online' ? '● ulangan' : connection === 'reconnecting' ? '● qayta ulanmoqda…' : '● ulanmoqda…'}
              {isDemo && ' · demo'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {webinar.status !== 'live' ? (
            <button className="btn-primary" onClick={() => start()}>▶ Efirni boshlash</button>
          ) : (
            <button className="btn-danger" onClick={() => confirm('Efir yakunlansinmi?') && end()}>
              ■ Efirni yakunlash
            </button>
          )}
        </div>
      </div>

      {/* 3 ustun */}
      <div className="grid min-h-0 flex-1 grid-cols-[300px_1fr_280px] gap-3 p-3 max-[1100px]:grid-cols-[260px_1fr] max-[860px]:grid-cols-1 max-[860px]:overflow-y-auto">
        <ControlColumn />
        <ChatColumn />
        <div className="max-[1100px]:hidden">
          <StatsColumn />
        </div>
      </div>
    </div>
  );
}
