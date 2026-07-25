import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../store/auth';
import { api } from '../lib/api';
import { demoWebinars } from '../lib/demo';
import type { Webinar } from '../types';
import { formatDateTime, statusColor, statusLabel } from '../lib/format';
import { WebinarFormModal } from './WebinarFormModal';
import { ReportModal } from './ReportModal';

export function WebinarsPage() {
  const isDemo = useAuth((s) => s.status === 'demo');
  const navigate = useNavigate();

  const [items, setItems] = useState<Webinar[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Webinar | 'new' | null>(null);
  const [report, setReport] = useState<Webinar | null>(null);

  async function refresh() {
    setLoading(true);
    if (isDemo) {
      setItems(demoWebinars);
      setLoading(false);
      return;
    }
    try {
      const res = await api.listWebinars();
      setItems(res.items);
    } catch {
      setItems([]);
    }
    setLoading(false);
  }

  useEffect(() => {
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  async function remove(w: Webinar) {
    if (!confirm(`"${w.title}" vebinari o‘chirilsinmi?`)) return;
    if (!isDemo) await api.deleteWebinar(w.id).catch(() => {});
    setItems((list) => list.filter((x) => x.id !== w.id));
  }

  return (
    <div className="mx-auto h-full max-w-6xl overflow-y-auto thin-scroll px-5 py-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <h1 className="text-[20px] font-semibold">Vebinarlar</h1>
          <p className="text-[13px] text-muted">Barcha vebinarlar va ularni boshqarish</p>
        </div>
        <button className="btn-primary" onClick={() => setEditing('new')}>
          + Yangi vebinar
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead className="border-b border-white/8 text-[12px] text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Nomi</th>
              <th className="px-4 py-3 font-medium">Holati</th>
              <th className="px-4 py-3 font-medium">Sana</th>
              <th className="px-4 py-3 font-medium text-center">Tomoshabin</th>
              <th className="px-4 py-3 font-medium text-center">Lead</th>
              <th className="px-4 py-3 font-medium text-right">Amallar</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">Yuklanmoqda…</td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-muted">
                  Hozircha vebinar yo‘q. “Yangi vebinar” tugmasidan boshlang.
                </td>
              </tr>
            ) : (
              items.map((w) => (
                <tr key={w.id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="font-medium">{w.title}</div>
                    {w.speakerName && <div className="text-[12px] text-muted">{w.speakerName}</div>}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${statusColor[w.status]}`}>
                      {w.status === 'live' && <span className="h-1.5 w-1.5 rounded-full bg-live animate-pulseLive" />}
                      {statusLabel[w.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-muted">{formatDateTime(w.scheduledAt)}</td>
                  <td className="px-4 py-3 text-center tabular-nums">
                    {w.status === 'draft' ? '—' : (w.viewersExtra || 0).toLocaleString('ru-RU')}
                  </td>
                  <td className="px-4 py-3 text-center tabular-nums text-muted">—</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        className="btn-primary !px-3 !py-1.5"
                        onClick={() => navigate(`/webinars/${w.id}/live`)}
                      >
                        Boshqarish
                      </button>
                      <button className="btn-ghost !px-3 !py-1.5" onClick={() => setReport(w)}>
                        Hisobot
                      </button>
                      <button className="btn-ghost !px-3 !py-1.5" onClick={() => setEditing(w)}>
                        Tahrir
                      </button>
                      <button className="btn-ghost !px-2.5 !py-1.5 text-live/80" onClick={() => remove(w)}>
                        O‘chirish
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editing && (
        <WebinarFormModal
          webinar={editing === 'new' ? null : editing}
          demo={isDemo}
          onClose={() => setEditing(null)}
          onSaved={(w) => {
            setEditing(null);
            setItems((list) => {
              const exists = list.some((x) => x.id === w.id);
              return exists ? list.map((x) => (x.id === w.id ? w : x)) : [w, ...list];
            });
          }}
        />
      )}

      {report && <ReportModal webinar={report} demo={isDemo} onClose={() => setReport(null)} />}
    </div>
  );
}
