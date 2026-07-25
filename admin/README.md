# Vebinar — Admin panel

Moderator/administrator paneli (TZ 3-bo'lim). Desktop brauzer uchun. React 18 + Vite + TS + Tailwind, glass dark uslub (viewer bilan uyg'un).

## Ishga tushirish

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:5174
```

Backend (`../backend`) 4100-portda ishlab tursa, Vite `/api` va `/socket.io` ni unga proxy qiladi.
Backendsiz — login ekranidagi **“Demo rejimda ko‘rish”** tugmasi bilan panelni ko‘rish mumkin.

## Ekranlar

- **Login** (`/login`) — email + parol, JWT + refresh (TZ 3.1)
- **Vebinarlar ro‘yxati** (`/`) — jadval, holat, amallar; yaratish/tahrirlash modali (TZ 3.2–3.3)
- **Jonli boshqaruv** (`/webinars/:id/live`) — 3 ustun (TZ 3.4):
  - **Chap:** slaydlar, ko‘rinish rejimi (video/slayd/split), tomoshabinlar qo‘shimcha soni, CTA toggle, chat rejimi
  - **Markaz:** chat moderatsiya (javob/qadash/o‘chirish/blok), e’lon
  - **O‘ng:** statistika (real/qo‘shimcha/jami, CTA, leadlar)

Real-time: admin `socket.io` orqali `webinar:{id}:admins` xonasiga ulanadi; `admin:stats`, `chat:message`, `viewers:update` hodisalarini oladi, `admin:*` yuboradi (REST orqali ham).

## Keyingi bosqichlar

PDF yuklash/konvertatsiya, hisobotlar (Excel/webhook), foydalanuvchi boshqaruvi — 5-bosqich.
