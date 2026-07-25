# Vebinar backend

NestJS + TypeORM + PostgreSQL + Socket.IO/Redis. Feature'lar bo'yicha clean architecture:
`presentation/` (controller, guard) · `application/` (servis) · `infrastructure/` (TypeORM entity).

## Ishga tushirish

```bash
# 1. PostgreSQL va Redis (repo ildizidan)
docker compose up -d postgres redis

# 2. Backend
cd backend
cp .env.example .env      # DB_*, JWT_*, VIEWER_TOKEN_SECRET ni to'ldiring
npm install
npm run start:dev         # nest start --watch
```

`TYPEORM_SYNC=true` bilan sxema entity'lardan avtomatik yaratiladi (migratsiya kerak emas).
Birinchi ishga tushishda standart admin yaratiladi (`.env` dagi `SEED_ADMIN_*`).

Tekshirish: `GET http://localhost:4100/api/v1/health`.

## Endpointlar (poydevor bosqichi)

Viewer (mobil WebView):

| Metod | Yo'l | Izoh |
|-------|------|------|
| POST | `/api/v1/auth/webview` | Mobil token → sessiya tokeni almashish (TZ 4.6 Variant A) |
| GET | `/api/v1/webinars/:id` | Vebinar ochiq holati (viewer token talab qilinadi) |

Admin panel:

| Metod | Yo'l | Rol |
|-------|------|-----|
| POST | `/api/v1/admin/auth/login` | — |
| POST | `/api/v1/admin/auth/refresh` | — |
| POST | `/api/v1/admin/auth/logout` | — |
| GET | `/api/v1/admin/auth/me` | admin/moderator |
| GET | `/api/v1/admin/webinars` | admin/moderator |
| GET | `/api/v1/admin/webinars/:id` | admin/moderator |
| POST | `/api/v1/admin/webinars` | admin |
| PATCH | `/api/v1/admin/webinars/:id` | admin/moderator |
| POST | `/api/v1/admin/webinars/:id/start` | admin/moderator |
| POST | `/api/v1/admin/webinars/:id/end` | admin/moderator |
| DELETE | `/api/v1/admin/webinars/:id` | admin |

## WebSocket

`socket.io`, `handshake.auth = { role: 'viewer'|'admin', token, webinarId }`.
Room'lar: `webinar:{id}` (hammaga), `webinar:{id}:admins` (faqat adminlar).
Redis adapter orqali gorizontal masshtablanadi. Hodisalar ro'yxati: TZ 4.3.

Poydevor bosqichida ulanish autentifikatsiyasi, room'lar, heartbeat va onlayn hisoblagich (presence)
tayyor. Chat/slayd/CTA hodisalarining to'liq mantig'i 2-bosqichda qo'shiladi.

## Keyingi bosqichlar

Batafsil reja repo ildizidagi [README](../README.md) da.
