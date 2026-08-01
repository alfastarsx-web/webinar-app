# Integratsiya rejasi — webinar → ai.myteacher.uz (aiteacher stack)

**Maqsad:** vebinar platformasini alohida servis emas, `ai.myteacher.uz` (aiteacher) stack'iga **modul** sifatida ulash (B variant). Bu auth, foydalanuvchilar va dizaynni qayta ishlatadi.

Bu hujjat `aiteacher-api` (NestJS 11 backend) va `aiteacher-admin-web` (Gravity UI admin) tahlili asosida tuzilgan.

---

## 1. Asosiy tushuncha — auth allaqachon bor

aiteacher stack'ida **admin ham, viewer ham JWT identifikatsiyaga ega**:

| Aktor | aiteacher'da kim | Auth |
|-------|------------------|------|
| Admin/moderator | `ADMIN` rolli `User` | `core/auth` (telefon+parol), global `JwtAccessGuard` |
| Viewer (tomoshabin) | mobil ilovaga kirgan `STUDENT` `User` | O'sha access JWT WebView'ga uzatiladi |

**Natija:** vebinar uchun alohida qurilgan quyidagilar **keraksiz bo'ladi** (aiteacher'nikiga almashadi):
- ❌ `auth` feature (admin login/refresh) → `core/auth`
- ❌ Viewer token exchange + `VIEWER_TOKEN_SECRET` → viewer'da mavjud student JWT
- ❌ `webinar_users` jadvali → `users`
- ❌ `admin_users` CRUD + `refresh_token` → `core/user` + `core/auth`

Ya'ni TZ §8'dagi "mobil ↔ WebView auth (Variant A/B)" savoli **yopiladi**: mobil ilova WebView'ga o'zining access JWT'sini beradi, backend uni `jwt-access` bilan tekshiradi, ism/telefon `users` dan olinadi.

---

## 2. Backend — `core/webinar` moduli

aiteacher konventsiyasi: `src/core/<feature>/{*.controller.ts, *.service.ts, dto/, entities/, enums/}`, `@/*` alias, `BaseEntity` (id/createdAt/updatedAt).

### Ko'chiriladigan entity'lar (BaseEntity'dan meros, `userId` orqali `User`ga bog'lanadi)
`webinar`, `webinar_session`, `chat_message`, `chat_block`, `slide_deck`, `slide_page`,
`cta_button`, `cta_click`, `banned_word`, `webinar_settings` (webhook URL).
**Tashlab yuboriladi:** `webinar_user`, `admin_user`, `refresh_token`, `app_setting` (umumiy).

### Servislar (deyarli o'zgarishsiz ko'chadi)
`webinars`, `chat` (+ moderation, rate-limiter, sanitizer), `cta`, `slides` (+ pdf-converter), `reports` (+ excel), `presence`, `viewers`, `webhook`.

### Gateway
`@WebSocketGateway({ namespace: 'webinar' })` — aiteacher'ning `/chat`, `/call` pattern'i bilan bir xil: handshake'da JWT verify (`JWT_ACCESS_SECRET`), `user:<userId>` xonasi. `admin:*` hodisalar `RolesGuard`/rol tekshiruvi bilan.

### Controllerlar
- **Viewer** (`/api/webinars/...`) — global `JwtAccessGuard` yetarli (kirgan student). `@CurrentUser('id')` bilan foydalanuvchi.
- **Admin** (`/api/admin/webinars/...`) — `@Roles(UserRole.ADMIN)`.

### Qayta ishlatiladigan infratuzilma
- Slayd rasmlari → `uploads/webinar/...`, `/public` orqali (ServeStatic). PDF→rasm mupdf WASM orqali (tizim paketi kerak emas).
- Swagger `/docs`ga avtomatik qo'shiladi (aiteacher CLI plugin).
- `app.module.ts`ga `WebinarModule` bitta qator.

---

## 3. Frontendlar

### Admin — `aiteacher-admin-web`ga qo'shiladi
Webinar admin allaqachon Gravity UI + aiteacher patternlarida qayta yozilgan (bizning `admin/`). Uni **aiteacher-admin-web ichiga modul sifatida** ko'chiramiz:
- `src/services/webinar/{api,query}.js`, `src/services/webinar-live/api.js` (mavjud fayllar deyarli tayyor)
- `src/ui/pages/webinars/`, `ui/pages/webinar-live/`, `ui/dialogs/webinar-form`, `webinar-report`
- `ui/constants.js` `NAV`ga "Vebinarlar" bandi (Video ikonkasi)
- Alohida login/AuthProvider **kerak emas** — aiteacher-admin'ning mavjud auth'idan foydalanadi

### Viewer — alohida mobil WebView app bo'lib qoladi (`viewer/`)
Bitta o'zgarish: kirish tokeni. Hozir mobil-entry token'ni almashtiryapti; endi **mobil ilova o'zining access JWT'sini** beradi:
`https://webinar.domen.uz/w/{webinarId}#token=<student access JWT>` (yoki JS-bridge orqali).
Viewer socket.io va REST shu JWT bilan aiteacher-api'ga ulanadi (`namespace: 'webinar'`).

---

## 4. Hal qilinishi kerak (aiteacher jamoasi bilan)

1. **Moderator roli.** aiteacher'da `MODERATOR` yo'q (faqat STUDENT/MENTOR/ADMIN, relation'lardan). Variantlar:
   (a) moderatorlar = `ADMIN`; (b) `UserRole.MODERATOR` qo'shish (`User` entity relation modeliga tegadi) — vebinar moderatsiyasini asosiy admindan ajratish uchun. **Tavsiya:** (b), lekin bu aiteacher-api'ning user modeliga o'zgarish.
2. **WebSocket masshtabi.** TZ 5.1: 1000 ulanish, 5000gacha masshtab. aiteacher gateway'lari hozir **in-memory presence** (Redis adapter yo'q). 1000+ va ko'p-instansiya uchun `@socket.io/redis-adapter` qo'shish kerak. **Tavsiya:** aiteacher-api'ga Redis adapter qo'shish (bir marta, boshqa gateway'larga ham foyda).
3. **Viewer auth tasdiqlash.** Mobil ilova WebView'ga student access JWT bera oladimi? (Bu TZ Variant A'dan sodda va xavfsizroq — mavjud sessiyadan foydalanadi.) Mobil jamoa bilan tasdiqlanadi.
4. **Deep link.** CTA `deeplink` turi uchun mobil ilova URL sxemasi/JS-bridge nomi (TZ §8).
5. **Webhook CRM manzili** (TZ §8).

---

## 5. Taxminiy hajm

| Ish | Hajm |
|-----|------|
| Backend `core/webinar` port (NestJS 11, BaseEntity, User refs, global guards, auth/viewer-token olib tashlash) | ~1–1.5 hafta |
| Admin sahifalarni aiteacher-admin-web'ga ko'chirish | ~1 hafta |
| Viewer auth o'zgarishi + mobil integratsiya | ~2–3 kun |
| Redis adapter + yuklama testi | ~2–3 kun |

Bizning standalone `webinar-app` kodi **manba/reference** bo'lib qoladi — mantiq (chat sanitize, presence, slaydlar, hisobotlar) 90% qayta ishlatiladi, faqat auth/DB qatlami aiteacher'ga moslanadi.

---

## 6. Muqobil (A variant) — agar integratsiya kechiktirilsa

`webinar-app` alohida servis bo'lib qoladi, aiteacher-admin unga havola/iframe orqali kiradi. Kamchilik: ikkita auth, foydalanuvchilar sinxronizatsiyasi. Bu hozir qurilgan holat — tez ishga tushirish uchun yaxshi, lekin uzoq muddatga B variant tavsiya etiladi.
