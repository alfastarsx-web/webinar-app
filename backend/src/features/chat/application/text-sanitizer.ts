export const MAX_MESSAGE_LENGTH = 300;

/**
 * Chat matnini xavfsiz holatga keltiradi (TZ 2.4.1, 5.3):
 *  - HTML belgilarini escape qiladi (XSS himoyasi);
 *  - havolalarni (URL) oddiy matnga aylantiradi — bosiladigan bo'lmaydi (spamdan himoya);
 *  - uzunlikni 300 belgiga cheklaydi;
 *  - ortiqcha bo'sh joy/qator uzilishlarini tozalaydi.
 *
 * Emoji (Unicode) o'zgarishsiz qoladi.
 */
export function sanitizeChatText(input: string): string {
  let text = (input ?? '').replace(/\r\n/g, '\n').trim();

  // Ko'p qatorli bo'shliqni cheklash
  text = text.replace(/\n{3,}/g, '\n\n');

  // Havolalarni "bosilmaydigan" qilish: nuqtadan keyin bo'sh joy qo'yamiz (foo .com)
  // shunda frontend uni link sifatida taniy olmaydi, lekin matn o'qiladi.
  text = text.replace(
    /\b((?:https?:\/\/|www\.)[^\s]+|[a-z0-9-]+\.(?:uz|com|net|org|ru|io|me|ly)(?:\/[^\s]*)?)/gi,
    (m) => m.replace(/\./g, '․'), // ASCII nuqta -> one-dot leader (U+2024), klik qilinmaydi
  );

  if (text.length > MAX_MESSAGE_LENGTH) {
    text = text.slice(0, MAX_MESSAGE_LENGTH);
  }

  // HTML escape — frontend dangerouslySetInnerHTML ishlatmasa ham, ikki qavat himoya
  return escapeHtml(text);
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/** Normalizatsiya — takror/stop-word taqqoslash uchun (kichik harf, bo'shliqsiz). */
export function normalizeForCompare(s: string): string {
  return (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}
