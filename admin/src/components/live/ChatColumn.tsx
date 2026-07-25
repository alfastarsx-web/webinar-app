import { useEffect, useRef, useState } from 'react';
import { useLive } from '../../store/live';
import type { ChatMessage } from '../../types';
import { timeShort } from '../../lib/format';

function MessageRow({ m }: { m: ChatMessage }) {
  const pin = useLive((s) => s.pin);
  const del = useLive((s) => s.deleteMessage);
  const block = useLive((s) => s.blockUser);

  if (m.system) {
    return <div className="py-1 text-center text-[11px] text-muted">{m.text}</div>;
  }

  return (
    <div className="group flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-white/[0.03]">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className={`text-[12px] font-semibold ${m.isModerator ? 'text-primary' : 'text-white/80'}`}>
            {m.userName}
          </span>
          {m.isModerator && (
            <span className="rounded bg-primary/20 px-1 py-px text-[9px] uppercase text-primary">mod</span>
          )}
          {m.isAnnouncement && <span className="text-[10px] text-primary">📢</span>}
          <span className="text-[10px] text-muted">{timeShort(m.createdAt)}</span>
        </div>
        <div className="text-[13px] text-white/95 break-words">{m.text}</div>
      </div>

      {!m.isModerator && m.id && (
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition group-hover:opacity-100">
          <button title="Qadash" className="rounded p-1 hover:bg-white/10" onClick={() => pin(m.id!)}>📌</button>
          <button title="O‘chirish" className="rounded p-1 hover:bg-white/10" onClick={() => del(m.id!)}>🗑</button>
          <button
            title="Bloklash"
            className="rounded p-1 hover:bg-white/10"
            onClick={() => m.userId && block(m.userId, 'moderator bloki')}
          >
            ⊘
          </button>
        </div>
      )}
    </div>
  );
}

export function ChatColumn() {
  const messages = useLive((s) => s.messages);
  const pinned = useLive((s) => s.pinned);
  const unpin = useLive((s) => s.unpin);
  const sendModerator = useLive((s) => s.sendModerator);
  const announce = useLive((s) => s.announce);

  const [text, setText] = useState('');
  const [asAnnounce, setAsAnnounce] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottom = useRef(true);

  useEffect(() => {
    if (atBottom.current && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  function submit() {
    const t = text.trim();
    if (!t) return;
    if (asAnnounce) announce(t);
    else sendModerator(t);
    setText('');
  }

  return (
    <div className="card flex min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-white/8 px-3 py-2">
        <span className="text-[13px] font-semibold">Jonli chat</span>
        <span className="text-[11px] text-muted">{messages.length} xabar</span>
      </div>

      {pinned && (
        <div className="mx-2 mt-2 flex items-start gap-2 rounded-lg glass-soft px-3 py-2">
          <span>📌</span>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold text-primary">{pinned.userName}</div>
            <div className="truncate text-[12px]">{pinned.text}</div>
          </div>
          <button className="text-[11px] text-muted hover:text-white" onClick={() => unpin()}>bekor</button>
        </div>
      )}

      <div
        ref={scrollRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="thin-scroll min-h-0 flex-1 overflow-y-auto px-1.5 py-2"
      >
        {messages.map((m, i) => (
          <MessageRow key={m.id ?? `s${i}`} m={m} />
        ))}
      </div>

      <div className="border-t border-white/8 p-2">
        <label className="mb-1.5 flex items-center gap-1.5 px-1 text-[11px] text-muted">
          <input type="checkbox" checked={asAnnounce} onChange={(e) => setAsAnnounce(e.target.checked)} />
          E’lon sifatida yuborish (📢)
        </label>
        <div className="flex items-end gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            placeholder="Moderator sifatida javob yozish…"
            className="input"
          />
          <button className="btn-primary shrink-0" onClick={submit}>Yuborish</button>
        </div>
      </div>
    </div>
  );
}
