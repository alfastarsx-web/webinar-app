# Deploy va operatsiya qo'llanmasi

Vebinar platformasini ishga tushirish (TZ 6-bosqich: sinov efiri, deploy, hujjatlashtirish).

Struktura **office.myteacher.uz (MyTeacher CRM) kabi**: **bitta NestJS servis** frontend'ni ham,
API'ni ham beradi, `pm2` bilan boshqariladi, `main`ga push'da GitHub Actions orqali avtomatik deploy.

- `/` → viewer (mobil WebView SPA)
- `/admin` → admin panel SPA
- `/api/v1` → REST API · `/api/docs` → Swagger · `/static` → slaydlar · `/socket.io` → WebSocket

## Deploy — office.myteacher.uz uslubi (tavsiya)

### Server talablari (bir marta)
Node 20+, PostgreSQL, Redis, `pm2`. Postgres'da `webinar` bazasi/foydalanuvchisi. (PDF→rasm konvertatsiya mupdf WASM orqali — hech qanday tizim paketi kerak emas.)

```bash
# repo
git clone git@github.com:alfastarsx-web/webinar-app.git /var/www/webinar
cd /var/www/webinar

# backend/.env (git'ga tushmaydi)
cat > backend/.env <<EOF
NODE_ENV=production
PORT=4100
CORS_ORIGINS=
DB_HOST=127.0.0.1
DB_PORT=5432
DB_NAME=webinar
DB_USER=webinar
DB_PASS=<kuchli-parol>
TYPEORM_SYNC=true
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
JWT_ACCESS_SECRET=<random-64>
JWT_REFRESH_SECRET=<random-64>
VIEWER_TOKEN_SECRET=<mobil-jamoa-bilan-umumiy-secret>
SEED_ADMIN_EMAIL=admin@webinar.uz
SEED_ADMIN_PASSWORD=<admin-parol>
STORAGE_DRIVER=local
STORAGE_LOCAL_DIR=storage
STORAGE_PUBLIC_URL=https://webinar.domen.uz/static
EOF

# build (frontend + backend) va pm2 bilan ishga tushirish
bash scripts/build.sh
pm2 start backend/dist/main.js --name webinar-api --cwd backend
pm2 save
```

Tekshirish: `curl http://localhost:4100/api/v1/health`. Nginx orqali domenga ulang (pastdagi namuna).

### Avtomatik deploy (GitHub Actions)
`.github/workflows/deploy.yaml` `main`ga har push'da: SSH → `git pull` → `scripts/build.sh` → `pm2 restart webinar-api`.
Repo **Settings → Secrets** ga qo'ying: `SSH_HOST` (46.8.195.59), `SSH_PRIVATE_KEY` (public jufti serverda `root ~/.ssh/authorized_keys` da). Bu office.myteacher.uz bilan bir xil mexanizm.

---

## Muqobil: Docker Compose (Postgres+Redis+backend birga)

Repo ildizida `.env` yarating (compose o'qiydi):

```bash
DB_NAME=webinar
DB_USER=webinar
DB_PASS=<kuchli-parol>
JWT_ACCESS_SECRET=<random-64>
JWT_REFRESH_SECRET=<random-64>
VIEWER_TOKEN_SECRET=<mobil-ilova-jamoasi-bilan-umumiy-secret>
PORT=4100
```

Ishga tushirish (backend `full` profilida quriladi):

```bash
docker compose --profile full up -d --build
docker compose logs -f backend
```

Backend `TYPEORM_SYNC=true` bilan sxemani entity'lardan yaratadi va standart admin
akkauntini seed qiladi (`SEED_ADMIN_EMAIL`/`SEED_ADMIN_PASSWORD`). **Prod'da** birinchi
kirishdan keyin parolni o'zgartiring va `SEED_DEMO=false` qo'ying.

Tekshirish: `curl https://webinar.domen.uz/api/v1/health` → `{"status":"ok"}`.
API hujjati: `https://webinar.domen.uz/api/docs` (Swagger).

## 2. Frontendlar (viewer + admin)

Ikkalasi statik build (React + Vite). CDN yoki nginx static:

```bash
cd viewer && npm ci && VITE_API_BASE=/api/v1 npm run build   # -> viewer/dist
cd ../admin && npm ci && VITE_API_BASE=/api/v1 npm run build  # -> admin/dist
```

`viewer/dist` va `admin/dist` ni tegishli domenlarga joylashtiring.

## 3. Nginx (namuna)

```nginx
# --- Viewer + API + WebSocket ---
server {
  listen 443 ssl http2;
  server_name webinar.domen.uz;
  # ssl_certificate ...; ssl_certificate_key ...;

  root /var/www/viewer;           # viewer/dist
  location / { try_files $uri /index.html; }

  location /api/       { proxy_pass http://127.0.0.1:4100; include /etc/nginx/proxy_params; }
  location /static/    { proxy_pass http://127.0.0.1:4100; }
  location /socket.io/ {
    proxy_pass http://127.0.0.1:4100;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_read_timeout 3600s;
  }
}

# --- Admin panel (alohida subdomen, indekslanmaydi — TZ 5.3) ---
server {
  listen 443 ssl http2;
  server_name admin.webinar.domen.uz;
  root /var/www/admin;            # admin/dist
  location / { try_files $uri /index.html; }
  location /api/       { proxy_pass http://127.0.0.1:4100; include /etc/nginx/proxy_params; }
  location /socket.io/ {
    proxy_pass http://127.0.0.1:4100;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
  }
}
```

`admin` domenida `robots.txt` bilan indekslashni yoping (TZ 5.3). Backend `CORS_ORIGINS`
ga ikkala domenni qo'shing.

## 4. Mobil ilova integratsiyasi

WebView URL: `https://webinar.domen.uz/w/{webinarId}?token=<JWT>`. Token mobil ilova
backendida `VIEWER_TOKEN_SECRET` bilan imzolanadi (TZ 4.6 Variant A). Payload:
`{ sub, name, phone, webinar_id, iat, exp }`. Aniq mexanizm (Variant A/B, deep link
formati) mobil ilova jamoasi bilan kelishiladi (TZ 8-ochiq masalalar).

## 5. Yuklama testi

`loadtest/` papkasiga qarang — 1000 ulanish, chat latency p95 < 500ms (TZ 5.1).

## 6. Masshtablash

WebSocket Redis adapter bilan gorizontal masshtablanadi (bir nechta backend instansiya +
umumiy Redis). Nginx `ip_hash` yoki sticky sessiya shart emas — Redis pub/sub barcha
instansiyalarni sinxronlaydi.

## Qabul mezonlari (TZ 7) — checklist

- [ ] YouTube unlisted efir iOS/Android WebView'da ochiladi (kanal "Allow embedding" yoqilgan — TZ 2.2.8)
- [ ] Slayd almashinishi < 1s, video ovozi uzilmaydi
- [ ] Chat xabari < 0.5s; emoji ikkala platformada
- [ ] Tomoshabinlar soni/ismlar real vaqtda
- [ ] CTA → lead bazaga; webhook ishlaydi
- [ ] Internet uzilib-ulanganda tiklanadi, xabar yo'qolmaydi
- [ ] Blok ishlaydi (ko'rish saqlanadi)
- [ ] 50MB/200 sahifa PDF konvertatsiya; moderatsiya amallari
- [ ] Hisobotlar .xlsx eksport
- [ ] Yuklama: 1000 WS ulanish, xabar < 500ms
- [ ] Swagger `/api/docs`; deploy README; `.env.example` topshirilgan
- [ ] Kritik zaifliklar (XSS/SQLi/huquq oshirish) yo'q
