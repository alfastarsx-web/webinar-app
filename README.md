# Vebinar platformasi

Jonli vebinar platformasi — mobil ilova WebView'i uchun vebinar sahifasi va moderator admin paneli.
Texnik topshiriq: `Vebinar_TZ_v1.0`.

## Loyiha tarkibi

| Papka | Komponent | Kim uchun | Yo'l |
|-------|-----------|-----------|------|
| [`backend/`](backend) | REST API + real-time + frontend'larni beradi | — | `/api`, `/socket.io`, `/static` (NestJS) |
| [`viewer/`](viewer) | Vebinar sahifasi (Viewer) | Mobil ilova foydalanuvchisi | `/viewer` (toza HTML/CSS/JS) |
| [`admin/`](admin) | Admin / moderator panel | Moderator / Administrator | `/admin` (toza HTML/CSS/JS) |

Struktura **office.myteacher.uz (CRM) kabi** — bitta NestJS servis API'ni ham, frontend'larni ham beradi (`pm2` + GitHub Actions deploy). Frontendlar **build'siz toza HTML/CSS/JS** (`socket.io` vendor qilingan).

## Texnologiya

- **Backend:** NestJS (Node.js + TypeScript), TypeORM · global prefiks `/api`
- **Real-time:** Socket.IO + Redis adapter (gorizontal masshtablash)
- **Ma'lumotlar bazasi:** PostgreSQL 15+ · **Kesh/pub-sub:** Redis 7
- **Fayl xotirasi:** lokal disk (`/static`) yoki S3-mos
- **Frontend:** toza HTML + CSS + Vanilla JS (build step yo'q)
- **Deploy:** `pm2` + GitHub Actions (yoki Docker Compose)

## Ishga tushirish (dev)

Ma'lumotlar bazasi va Redis'ni Docker orqali ko'taring, keyin backend'ni ishga tushiring:

```bash
docker compose up -d postgres redis
cd backend
cp .env.example .env   # DB_* va JWT_* qiymatlarni to'ldiring
npm install
npm run start:dev
```

Batafsil: [`backend/README.md`](backend/README.md).

## Bosqichlar (TZ 6-bo'lim)

1. ✅ Backend poydevori — DB sxemasi, auth, vebinar CRUD, WebSocket skeleti
2. ✅ Real-time yadro — chat, tomoshabinlar hisoblagichi, Redis pub/sub
3. ✅ Viewer sahifasi — video, chat UI, CTA, barcha holatlar
4. ✅ Admin panel — login, vebinarlar ro'yxati, 3 ustunli jonli boshqaruv, moderatsiya
5. ✅ Hisobotlar + slaydlar — loglar, leadlar, Excel eksport, webhook, PDF→WebP sinxron slaydlar
6. ✅ Deploy hujjati + yuklama testi + Swagger/OpenAPI (`/api/docs`)

Deploy: [`DEPLOY.md`](DEPLOY.md) · Yuklama testi: [`loadtest/`](loadtest)

> **Ishga tushirish uchun ochiq masalalar (TZ 8):** mobil ilova ↔ WebView auth (Variant A/B),
> deep link formati, domen/hosting, brend ranglari, webhook CRM manzili — buyurtmachi/mobil
> jamoa bilan kelishiladi. Backend ikkala auth variantiga tayyor.
