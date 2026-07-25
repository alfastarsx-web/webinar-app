# Vebinar Viewer (WebView sahifasi)

Mobil ilova WebView'i uchun vebinar sahifasi (TZ 2-bo'lim). React 18 + Vite + TypeScript + Tailwind.
Mobil vertikal (320–480px), qorong'i mavzu, o'zbek (lotin).

## Ishga tushirish

```bash
npm install
npm run dev      # http://localhost:5173  (demo rejim — token yo'q)
```

Backend bilan (real rejim): backend'ni `:4100` da ishga tushiring — Vite `/api` va
`/socket.io` ni proxy qiladi. WebView kirish manzili:

```
http://localhost:5173/w/{webinarId}?token=<mobil-ilova-JWT>
```

Token sahifa yuklangach manzil satridan olib tashlanadi (TZ 4.6). Token bo'lmasa —
**demo rejim** ishga tushadi (jonli chat/tomoshabinlar simulyatsiyasi, dizayn ko'rigi uchun).

## Nima bor (TZ 2-bo'lim)

- **Status paneli** (sticky): JONLI EFIR + tomoshabinlar soni
- **Video** — YouTube IFrame (playsinline/rel/modestbranding), qattiq rejimda overlay (TZ 2.2.4)
- **Ko'rinish rejimlari** — video / slide / split; video DOM'dan o'chmaydi, ovoz uzilmaydi (TZ 2.3.5)
- **Sarlavha + tomoshabinlar qatori** — "Siz, … va yana N kishi kuzatmoqda" (ismlar aylanadi)
- **CTA** — lead / link / deeplink / form (modal); glow animatsiya; qayta bosilmaydi
- **Jonli chat** — auto-scroll, "↓ Yangi xabarlar (N)", qadalgan xabar, MODERATOR/e'lon/tizim xabarlari
- **Xabar paneli** — emoji-picker (40 ta), 300 belgi, rad javoblari (slow/blok/…)
- **Holatlar** — kutish (countdown), yakunlangan (+CTA), ulanish yo'qoldi banneri, skeleton, blok
- Wake Lock (ekran o'chmasligi), avtomatik qayta ulanish (1→2→4→8s)

## Skriptlar

| Skript | Vazifa |
|--------|--------|
| `npm run dev` | Dev server (HMR) |
| `npm run build` | Production build (`dist/`) |
| `npm run check` | TypeScript typecheck |
