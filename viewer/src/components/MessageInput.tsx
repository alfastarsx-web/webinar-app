import { useEffect, useState } from 'react';
import { useStore } from '../store';
import { reasonText } from '../lib/format';

const EMOJIS = [
  '😊', '😂', '🔥', '👍', '🙏', '❤️', '👏', '🎉', '🤔', '😍',
  '🙋', '✅', '💯', '😮', '😢', '👌', '🚀', '⭐', '💪', '🤩',
  '😅', '🥰', '😎', '🙌', '✍️', '📚', '💡', '⏰', '❓', '‼️',
  '😄', '😉', '🥳', '👀', '🤝', '💖', '🌟', '📝', '🎯', '🙂',
];

const MAX = 300;

export function MessageInput() {
  const send = useStore((s) => s.sendMessage);
  const chatMode = useStore((s) => s.webinar?.chatMode ?? 'open');
  const blocked = useStore((s) => s.blocked);
  const reject = useStore((s) => s.reject);
  const dismissReject = useStore((s) => s.dismissReject);

  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);

  const disabled = blocked || chatMode === 'disabled' || chatMode === 'readonly';

  useEffect(() => {
    if (!reject) return;
    const t = setTimeout(dismissReject, 3000);
    return () => clearTimeout(t);
  }, [reject, dismissReject]);

  if (chatMode === 'disabled') return null;

  function submit() {
    const t = text.trim();
    if (!t || disabled) return;
    send(t);
    setText('');
    setShowEmoji(false);
  }

  const hint = blocked
    ? 'Siz moderator tomonidan cheklangansiz'
    : chatMode === 'readonly'
      ? 'Chat faqat o‘qish uchun'
      : chatMode === 'slow'
        ? 'Sekin rejim'
        : null;

  return (
    <div className="border-t border-border bg-bg px-3 pt-2 pb-3">
      {reject && (
        <div className="mb-1.5 rounded-lg bg-live/15 px-3 py-1.5 text-[12px] text-live animate-slideUp">
          {reasonText(reject.reason, reject.retryAfterSeconds)}
        </div>
      )}

      {showEmoji && !disabled && (
        <div className="mb-2 grid grid-cols-8 gap-1 rounded-xl border border-border bg-surface p-2 animate-slideUp">
          {EMOJIS.map((e) => (
            <button
              key={e}
              onClick={() => setText((t) => (t + e).slice(0, MAX))}
              className="rounded-lg py-1.5 text-[20px] hover:bg-surface2"
            >
              {e}
            </button>
          ))}
        </div>
      )}

      {hint && <div className="mb-1 px-1 text-[11px] text-muted">{hint}</div>}

      <div className="flex items-end gap-2">
        <button
          onClick={() => setShowEmoji((v) => !v)}
          disabled={disabled}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-surface2 text-[20px] disabled:opacity-40"
          aria-label="Emoji"
        >
          🙂
        </button>
        <div className="flex min-w-0 flex-1 items-center rounded-2xl bg-surface2 px-3">
          <input
            value={text}
            disabled={disabled}
            maxLength={MAX}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
            onFocus={() => setShowEmoji(false)}
            placeholder={disabled ? '—' : 'Xabar yozing…'}
            className="min-w-0 flex-1 bg-transparent py-3 text-[15px] outline-none placeholder:text-muted disabled:opacity-50"
          />
          {text.length > MAX - 40 && (
            <span className="ml-1 text-[11px] tabular-nums text-muted">{MAX - text.length}</span>
          )}
        </div>
        <button
          onClick={submit}
          disabled={disabled || !text.trim()}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-white transition active:scale-95 disabled:opacity-40"
          aria-label="Yuborish"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
            <path d="M3 20l18-8L3 4v6l12 2-12 2z" />
          </svg>
        </button>
      </div>
    </div>
  );
}
