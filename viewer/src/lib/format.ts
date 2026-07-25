/** 1247 -> "1 247" (o'zbekcha ming ajratuvchi bo'sh joy). */
export function formatCount(n: number): string {
  return n.toLocaleString('ru-RU').replace(/ /g, ' ');
}

/** Tomoshabinlar ismlari qatori (TZ 2.5.3). */
export function viewersLine(total: number, names: string[], selfName?: string): string {
  const shown = [...names];
  if (selfName && !shown.includes(selfName)) shown.unshift('Siz');
  const list = shown.slice(0, 4);
  const rest = Math.max(0, total - list.length);
  if (list.length === 0) return `${formatCount(total)} kishi kuzatmoqda`;
  const joined = list.join(', ');
  return rest > 0
    ? `${joined} va yana ${formatCount(rest)} kishi kuzatmoqda`
    : `${joined} kuzatmoqda`;
}

export function reasonText(reason?: string, retryAfter?: number): string {
  switch (reason) {
    case 'too_fast':
      return `Biroz kuting…${retryAfter ? ` (${retryAfter}s)` : ''}`;
    case 'duplicate':
      return 'Bir xil xabar takrorlanmasin';
    case 'blocked':
      return 'Siz moderator tomonidan cheklangansiz';
    case 'readonly':
      return 'Chat hozircha faqat o‘qish uchun';
    case 'disabled':
      return 'Chat o‘chirilgan';
    case 'hidden':
      return 'Xabar qoidalarga zid — yashirildi';
    default:
      return 'Xabar yuborilmadi';
  }
}
