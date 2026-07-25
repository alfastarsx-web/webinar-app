# Yuklama testi

Vebinar WebSocket yuklama testi — TZ 5.1 (1000 bir vaqtdagi ulanish, chat xabari < 500ms) va
7-bosqich qabul mezoni uchun.

## Ishga tushirish

Avval backend + Postgres + Redis ishlab tursin va bitta **jonli** vebinar bo'lsin
(admin paneldan yarating va "Efirni boshlash"ni bosing).

```bash
cd loadtest
npm install

TARGET=http://localhost:4100 \
WEBINAR_ID=<jonli-vebinar-uuid> \
VIEWER_TOKEN_SECRET=<backend .env dagi qiymat> \
COUNT=1000 RAMP_MS=20000 CHATTERS=50 \
npm start
```

## Parametrlar

| O'zgaruvchi | Standart | Izoh |
|-------------|----------|------|
| `TARGET` | `http://localhost:4100` | Backend manzili |
| `WEBINAR_ID` | — (majburiy) | Jonli vebinar id |
| `VIEWER_TOKEN_SECRET` | `dev-viewer-secret` | Backend `.env` bilan bir xil |
| `COUNT` | `1000` | Virtual tomoshabinlar soni |
| `RAMP_MS` | `20000` | Ulanishlarni yoyish oynasi (ms) |
| `CHATTERS` | `50` | Nechtasi chat yozadi |

## Natija

Har 5 soniyada: ulangan/xato soni, yuborilgan chat, **chat latency p50/p95 (ms)**.
Qabul mezoni: 1000 ulanishda p95 < 500ms.
