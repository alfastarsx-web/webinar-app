export function formatNumber(n) {
    if (n == null || isNaN(n)) return '0'
    return Math.round(n).toLocaleString('ru-RU')
}

export function extractDigits(v) {
    return (v ?? '').replace(/\D/g, '')
}

export function formatPhoneNumber(v) {
    const d = extractDigits(v).slice(0, 12)
    const p = []
    if (d.length > 0) p.push(d.slice(0, 3))
    if (d.length > 3) p.push(d.slice(3, 5))
    if (d.length > 5) p.push(d.slice(5, 8))
    if (d.length > 8) p.push(d.slice(8, 10))
    if (d.length > 10) p.push(d.slice(10, 12))
    return p.join(' ')
}

export function formatDuration(sec) {
    if (!sec) return '0:00'
    const m = Math.floor(sec / 60)
    const s = Math.floor(sec % 60)
    return `${m}:${String(s).padStart(2, '0')}`
}

export function formatDateTime(iso) {
    if (!iso) return '—'
    return new Date(iso).toLocaleString('uz-UZ', {
        day: '2-digit', month: '2-digit', year: 'numeric',
        hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent',
    })
}

export function timeShort(iso) {
    return new Date(iso).toLocaleTimeString('uz-UZ', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent'})
}
