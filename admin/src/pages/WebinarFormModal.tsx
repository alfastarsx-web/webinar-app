import { useState } from 'react';
import { api } from '../lib/api';
import type { Webinar } from '../types';

interface Props {
  webinar: Webinar | null;
  demo: boolean;
  onClose: () => void;
  onSaved: (w: Webinar) => void;
}

/** Vebinar yaratish/tahrirlash (TZ 3.3). */
export function WebinarFormModal({ webinar, demo, onClose, onSaved }: Props) {
  const [form, setForm] = useState({
    title: webinar?.title ?? '',
    description: webinar?.description ?? '',
    speakerName: webinar?.speakerName ?? '',
    speakerTitle: webinar?.speakerTitle ?? '',
    youtubeUrl: webinar?.youtubeVideoId ? `https://youtu.be/${webinar.youtubeVideoId}` : '',
    scheduledAt: webinar?.scheduledAt ? webinar.scheduledAt.slice(0, 16) : '',
    videoControlMode: webinar?.videoControlMode ?? 'strict',
    chatMode: webinar?.chatMode ?? 'open',
    viewersExtra: webinar?.viewersExtra ?? 0,
    accessOpen: webinar?.accessOpen ?? true,
  });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const set = (k: string, v: unknown) => setForm((f) => ({ ...f, [k]: v }));

  async function save() {
    if (!form.title.trim()) {
      setErr('Vebinar nomini kiriting');
      return;
    }
    setBusy(true);
    setErr(null);
    const payload: any = {
      title: form.title.trim(),
      description: form.description || undefined,
      speakerName: form.speakerName || undefined,
      speakerTitle: form.speakerTitle || undefined,
      youtubeUrl: form.youtubeUrl || undefined,
      scheduledAt: form.scheduledAt ? new Date(form.scheduledAt).toISOString() : undefined,
      videoControlMode: form.videoControlMode,
      chatMode: form.chatMode,
      viewersExtra: Number(form.viewersExtra) || 0,
      accessOpen: form.accessOpen,
    };

    if (demo) {
      onSaved({
        ...(webinar ?? ({} as Webinar)),
        id: webinar?.id ?? `demo-${Date.now()}`,
        status: webinar?.status ?? (payload.scheduledAt ? 'scheduled' : 'draft'),
        currentSlideIndex: webinar?.currentSlideIndex ?? 0,
        chatSlowSeconds: 30,
        viewersNamesCount: 12,
        joinAnnounce: false,
        startedAt: webinar?.startedAt ?? null,
        endedAt: webinar?.endedAt ?? null,
        createdAt: webinar?.createdAt ?? new Date().toISOString(),
        viewMode: webinar?.viewMode ?? 'video',
        youtubeVideoId: form.youtubeUrl ? form.youtubeUrl.split('/').pop() ?? null : null,
        ...payload,
      });
      return;
    }

    try {
      const saved = webinar
        ? await api.updateWebinar(webinar.id, payload)
        : await api.createWebinar(payload);
      onSaved(saved);
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-4" onClick={onClose}>
      <div
        className="glass max-h-[90vh] w-full max-w-lg overflow-y-auto thin-scroll rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="mb-4 text-[17px] font-semibold">
          {webinar ? 'Vebinarni tahrirlash' : 'Yangi vebinar'}
        </h2>

        <div className="flex flex-col gap-3">
          <div>
            <label className="label">Vebinar nomi (mavzusi) *</label>
            <input className="input" value={form.title} onChange={(e) => set('title', e.target.value)} />
          </div>
          <div>
            <label className="label">Qisqacha tavsif</label>
            <input className="input" value={form.description} onChange={(e) => set('description', e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Spiker ismi</label>
              <input className="input" value={form.speakerName} onChange={(e) => set('speakerName', e.target.value)} />
            </div>
            <div>
              <label className="label">Spiker lavozimi</label>
              <input className="input" value={form.speakerTitle} onChange={(e) => set('speakerTitle', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">YouTube efir havolasi</label>
            <input
              className="input"
              placeholder="https://youtube.com/live/… yoki VIDEO_ID"
              value={form.youtubeUrl}
              onChange={(e) => set('youtubeUrl', e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Boshlanish sanasi/vaqti</label>
              <input
                className="input"
                type="datetime-local"
                value={form.scheduledAt}
                onChange={(e) => set('scheduledAt', e.target.value)}
              />
            </div>
            <div>
              <label className="label">Boshlang‘ich qo‘shimcha son</label>
              <input
                className="input"
                type="number"
                min={0}
                value={form.viewersExtra}
                onChange={(e) => set('viewersExtra', e.target.value)}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Video boshqaruvi</label>
              <select className="input" value={form.videoControlMode} onChange={(e) => set('videoControlMode', e.target.value)}>
                <option value="strict">Qattiq</option>
                <option value="free">Erkin</option>
              </select>
            </div>
            <div>
              <label className="label">Chat holati</label>
              <select className="input" value={form.chatMode} onChange={(e) => set('chatMode', e.target.value)}>
                <option value="open">Ochiq</option>
                <option value="slow">Sekin</option>
                <option value="readonly">Faqat o‘qish</option>
                <option value="disabled">O‘chirilgan</option>
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={form.accessOpen} onChange={(e) => set('accessOpen', e.target.checked)} />
            Kirish ochiq
          </label>

          {err && <div className="rounded-lg bg-live/15 px-3 py-2 text-[12px] text-live">{err}</div>}
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button className="btn-ghost" onClick={onClose}>Bekor qilish</button>
          <button className="btn-primary" onClick={save} disabled={busy}>
            {busy ? 'Saqlanmoqda…' : 'Saqlash'}
          </button>
        </div>
      </div>
    </div>
  );
}
