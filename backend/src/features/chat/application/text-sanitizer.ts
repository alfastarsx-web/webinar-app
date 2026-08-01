export const MAX_MESSAGE_LENGTH = 300;

/**
 * Chat matnini xavfsiz holatga keltiradi (TZ 2.4.1, 5.3):
 *  - havolalarni (URL) oddiy matnga aylantiradi — bosiladigan bo'lmaydi (spamdan himoya);
 *  - uzunlikni 300 belgiga cheklaydi;
 *  - ortiqcha bo'sh joy/qator uzilishlarini tozalaydi.
 *
 * Emoji (Unicode) o'zgarishsiz qoladi.
 *
 * DIQQAT: HTML escape bu yerda QILINMAYDI — matn xom saqlanadi. XSS himoyasi
 * render paytida frontendda amalga oshiriladi (viewer/admin har doim esc() bilan
 * chiqaradi). Bu yerda ham escape qilish "double-escape" ga olib keladi
 * (masalan ' -> &#039; ekranda ko'rinib qoladi).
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

  return text;
}

/** Normalizatsiya — takror/stop-word taqqoslash uchun (kichik harf, bo'shliqsiz). */
export function normalizeForCompare(s: string): string {
  return (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
}
