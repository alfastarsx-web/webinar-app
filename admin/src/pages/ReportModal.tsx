import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { demoLeads, demoSummary, demoViewerLog } from '../lib/demo';
import { formatCount } from '../lib/format';
import type { Webinar } from '../types';

interface Props {
  webinar: Webinar;
  demo: boolean;
  onClose: () => void;
}

type Tab = 'summary' | 'viewers' | 'leads';

const LEAD_STATUS: Record<string, string> = {
  new: 'Yangi',
  called: 'Qo‘ng‘iroq qilindi',
  won: 'Sotildi',
  lost: 'Rad etdi',
};

function mins(sec: number) {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function ReportModal({ webinar, demo, onClose }: Props) {
  const [tab, setTab] = useState<Tab>('summary');
  const [summary, setSummary] = useState<any>(null);
  const [viewers, setViewers] = useState<any[]>([]);
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      if (demo) {
        setSummary(demoSummary);
        setViewers(demoViewerLog);
        setLeads(demoLeads);
      } else {
        const [s, v, l] = await Promise.all([
          api.reportSummary(webinar.id).catch(() => null),
          api.reportViewers(webinar.id).catch(() => []),
          api.reportLeads(webinar.id).catch(() => []),
        ]);
        setSummary(s);
        setViewers(v);
        setLeads(l);
      }
      setLoading(false);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [webinar.id, demo]);

  async function setLeadStatus(id: string, status: string) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, status } : l)));
    if (!demo) await api.updateLead(id, { status }).catch(() => {});
  }

  const maxRet = Math.max(1, ...(summary?.retention?.map((r: any) => r.active) ?? [1]));

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" onClick={onClose}>
      <div
        className="glass flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3">
          <div>
            <h2 className="text-[16px] font-semibold">Hisobot</h2>
            <p className="text-[12px] text-muted">{webinar.title}</p>
          </div>
          <button className="btn-ghost" onClick={onClose}>Yopish</button>
        </div>

        <div className="flex gap-1 border-b border-white/8 px-4">
          {(['summary', 'viewers', 'leads'] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`border-b-2 px-3 py-2.5 text-[13px] font-medium transition ${
                tab === t ? 'border-primary text-white' : 'border-transparent text-muted hover:text-white'
              }`}
            >
              {t === 'summary' ? 'Umumiy' : t === 'viewers' ? 'Tomoshabinlar' : 'Leadlar'}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto thin-scroll p-5">
          {loading ? (
            <div className="py-10 text-center text-muted">Yuklanmoqda…</div>
          ) : tab === 'summary' ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Metric label="Noyob tomoshabin" value={formatCount(summary?.uniqueViewers ?? 0)} />
                <Metric label="Peak (bir vaqtda)" value={formatCount(summary?.peak ?? 0)} />
                <Metric label="O‘rtacha ko‘rish" value={mins(summary?.avgDurationSeconds ?? 0)} />
                <Metric label="Konversiya" value={`${summary?.conversionPercent ?? 0}%`} accent="text-warning" />
                <Metric label="Chat xabarlari" value={formatCount(summary?.chatMessages ?? 0)} />
                <Metric label="Faol yozganlar" value={formatCount(summary?.activeChatters ?? 0)} />
                <Metric label="CTA bosilgan" value={formatCount(summary?.ctaClicks ?? 0)} />
                <Metric label="Leadlar" value={formatCount(summary?.leads ?? 0)} accent="text-success" />
              </div>

              <div className="card p-4">
                <div className="mb-3 text-[12px] font-semibold uppercase tracking-wide text-muted">
                  Chiqib ketish grafigi (retention)
                </div>
                <div className="flex h-32 items-end gap-1">
                  {(summary?.retention ?? []).map((r: any, i: number) => (
                    <div
                      key={i}
                      className="flex-1 rounded-t bg-primary/70"
                      style={{ height: `${(r.active / maxRet) * 100}%` }}
                      title={`${r.t}% · ${r.active}`}
                    />
                  ))}
                </div>
                <div className="mt-1 flex justify-between text-[10px] text-muted">
                  <span>Boshlanish</span>
                  <span>Yakun</span>
                </div>
              </div>
            </div>
          ) : tab === 'viewers' ? (
            <ReportTable
              onExport={() => api.downloadReport(webinar.id, 'viewers')}
              demo={demo}
              head={['Ism', 'Telefon', 'Ko‘rgan', 'Sessiya', 'Xabar', 'CTA', 'Qurilma']}
              rows={viewers.map((v) => [
                v.name,
                v.phone ?? '—',
                mins(v.totalSeconds),
                String(v.sessions),
                String(v.messages),
                v.ctaClicked ? '✓' : '—',
                v.device,
              ])}
            />
          ) : (
            <div>
              <ExportBar onExport={() => api.downloadReport(webinar.id, 'leads')} demo={demo} />
              <div className="mt-2 overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="text-[11px] text-muted">
                    <tr>
                      <th className="px-2 py-2">Ism</th>
                      <th className="px-2 py-2">Telefon</th>
                      <th className="px-2 py-2">CTA</th>
                      <th className="px-2 py-2">Efirdan</th>
                      <th className="px-2 py-2">Slayd</th>
                      <th className="px-2 py-2">Holati</th>
                    </tr>
                  </thead>
                  <tbody>
                    {leads.length === 0 ? (
                      <tr><td colSpan={6} className="px-2 py-6 text-center text-muted">Lead yo‘q</td></tr>
                    ) : leads.map((l) => (
                      <tr key={l.id} className="border-t border-white/5">
                        <td className="px-2 py-2">{l.name ?? '—'}</td>
                        <td className="px-2 py-2 text-muted">{l.phone ?? '—'}</td>
                        <td className="px-2 py-2">{l.ctaTitle}</td>
                        <td className="px-2 py-2 tabular-nums">{l.secondsSinceJoin != null ? mins(l.secondsSinceJoin) : '—'}</td>
                        <td className="px-2 py-2 tabular-nums">{l.slideIndex != null ? l.slideIndex + 1 : '—'}</td>
                        <td className="px-2 py-2">
                          <select
                            value={l.status}
                            onChange={(e) => setLeadStatus(l.id, e.target.value)}
                            className="rounded-md glass-soft px-2 py-1 text-[12px] outline-none"
                          >
                            {Object.entries(LEAD_STATUS).map(([k, v]) => (
                              <option key={k} value={k}>{v}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Metric({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="card p-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className={`mt-1 text-[20px] font-bold tabular-nums ${accent ?? ''}`}>{value}</div>
    </div>
  );
}

function ExportBar({ onExport, demo }: { onExport: () => void; demo: boolean }) {
  return (
    <div className="flex justify-end">
      <button
        className="btn-ghost"
        onClick={() => (demo ? alert('Demo rejimda eksport mavjud emas') : onExport())}
      >
        ⬇ Excel (.xlsx)
      </button>
    </div>
  );
}

function ReportTable({
  head,
  rows,
  onExport,
  demo,
}: {
  head: string[];
  rows: string[][];
  onExport: () => void;
  demo: boolean;
}) {
  return (
    <div>
      <ExportBar onExport={onExport} demo={demo} />
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-left text-[13px]">
          <thead className="text-[11px] text-muted">
            <tr>{head.map((h) => <th key={h} className="px-2 py-2">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={head.length} className="px-2 py-6 text-center text-muted">Ma’lumot yo‘q</td></tr>
            ) : rows.map((r, i) => (
              <tr key={i} className="border-t border-white/5">
                {r.map((c, j) => <td key={j} className="px-2 py-2">{c}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
