import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import type { ChatMessageDto } from '../types';
import { MessageInput } from './MessageInput';

function MessageRow({ m, selfName }: { m: ChatMessageDto; selfName: string }) {
  if (m.system) {
    return (
      <div className="my-1 text-center text-[11px] text-muted animate-slideUp">{m.text}</div>
    );
  }
  const isSelf = m.userName === selfName || m.userId === 'me';
  if (m.isAnnouncement) {
    return (
      <div className="my-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-2 animate-slideUp">
        <div className="text-[11px] font-semibold text-primary">📢 E’LON</div>
        <div className="text-[14px]">{m.text}</div>
      </div>
    );
  }
  return (
    <div className="animate-slideUp px-0.5 py-1">
      <span
        className={`mr-1.5 text-[13px] font-semibold ${
          m.isModerator ? 'text-primary' : isSelf ? 'text-emerald-400' : 'text-white/80'
        }`}
      >
        {m.userName}
        {m.isModerator && (
          <span className="ml-1 rounded bg-primary/20 px-1 py-px text-[9px] uppercase tracking-wide text-primary align-middle">
            Moderator
          </span>
        )}
        :
      </span>
      <span className="text-[15px] text-white/95 break-words">{m.text}</span>
    </div>
  );
}

export function Chat() {
  const messages = useStore((s) => s.messages);
  const pinned = useStore((s) => s.pinned);
  const selfName = useStore((s) => s.viewerName);

  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const [newCount, setNewCount] = useState(0);
  const prevLen = useRef(messages.length);

  // Yangi xabarda: pastda bo'lsa avto-scroll, aks holda hisoblagich (TZ 2.4.3)
  useEffect(() => {
    const added = messages.length - prevLen.current;
    prevLen.current = messages.length;
    if (added <= 0) return;
    if (atBottomRef.current) {
      requestAnimationFrame(() => scrollToBottom());
    } else {
      setNewCount((c) => c + added);
    }
  }, [messages.length]);

  function scrollToBottom() {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    atBottomRef.current = true;
    setNewCount(0);
  }

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight;
    atBottomRef.current = dist < 60;
    if (atBottomRef.current) setNewCount(0);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center gap-2 px-4 pt-3 pb-1 no-select">
        <span className="text-[13px] font-semibold">💬 Jonli chat</span>
      </div>

      {pinned && (
        <div className="mx-3 mb-1 flex items-start gap-2 rounded-lg border border-border bg-surface2 px-3 py-2">
          <span className="text-[13px]">📌</span>
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-primary">{pinned.userName}</div>
            <div className="truncate text-[13px] text-white/90">{pinned.text}</div>
          </div>
        </div>
      )}

      <div className="relative min-h-0 flex-1">
        <div
          ref={scrollRef}
          onScroll={onScroll}
          className="thin-scroll h-full overflow-y-auto px-4 pb-2"
        >
          {messages.map((m, i) => (
            <MessageRow key={m.id ?? `sys-${i}`} m={m} selfName={selfName} />
          ))}
        </div>

        {newCount > 0 && (
          <button
            onClick={scrollToBottom}
            className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1.5 text-[12px] font-medium text-white shadow-lg"
          >
            ↓ Yangi xabarlar ({newCount})
          </button>
        )}
      </div>

      <MessageInput />
    </div>
  );
}
