# Vebinar — Admin panel

Moderator/administrator paneli. **Dizayn tizimi `ai.myteacher.uz` (aiteacher-admin-web) bilan bir xil** —
bu panel keyinchalik ai.myteacher.uz admin platformasiga ulanadi.

## Stack (ai.myteacher.uz bilan bir xil)

React 19 + Vite · **Gravity UI** (`@gravity-ui/uikit`, light theme, indigo #4f46e5 re-tint) ·
Plus Jakarta Sans · React Router v7 · React Query · Axios · socket.io-client. Path alias `@` → `src/`.

## Ishga tushirish

```bash
cp .env.example .env
npm install
npm run dev          # http://localhost:5174
```

Vebinar backend (`../backend`) 4100-portda ishlab tursin — Vite `/api` va `/socket.io` ni unga proxy qiladi.
Token'lar `localStorage`da (`access_token` / `refresh_token`) — ai.myteacher.uz bilan bir xil kalitlar,
integratsiya paytida sessiya bo'lishilishi uchun.

## Arxitektura (ai.myteacher.uz patternlari)

- **Xizmat qatlami** — `src/services/<domain>/{api.js, query.js}`; umumiy `services/api.js` (Bearer + 401 refresh),
  `services/query.js` (`queryClient` + `useInfoMutation`), `services/toaster.js`.
- **Providerlar** — `AuthProvider` (`useAuth`), `HeaderProvider` (`useHeader` → topbar sarlavhasi).
- **Layout** — `ui/layouts/app-layout` (240px qorong'i sidebar + oq topbar), `NAV`/`palette` `ui/constants.js`da.
- **Komponentlar** — `BrandLogo`, `StatCard`, `DataTableCard`, `ConfirmDialog`.
- **Sahifalar** — `ui/pages/<page>`; **Dialoglar** — `ui/dialogs/<dialog>`.
- Barcha matnlar o'zbekcha; inline `style` obyektlari + `palette`.

## Ekranlar

- **Login** (`/login`) — split-panel brand + forma (email/parol, JWT+refresh)
- **Vebinarlar** (`/`) — `DataTableCard` jadval, yaratish/tahrirlash + hisobot dialoglari
- **Jonli boshqaruv** (`/webinars/:id/live`) — 3 ustun: slaydlar/ko'rinish/tomoshabin/CTA/chat rejimi,
  chat moderatsiya, real-time statistika (socket.io)
- **Foydalanuvchilar** (`/users`) — moderator CRUD
- **Sozlamalar** (`/settings`) — lead webhook

> Eslatma: bu versiya oldingi Tailwind/demo-rejim admin panelini to'liq almashtiradi. Demo rejim yo'q —
> panel real backendga (yoki ai.myteacher.uz backendiga) ulanadi.
