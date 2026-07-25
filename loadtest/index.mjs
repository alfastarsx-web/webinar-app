/**
 * Vebinar WebSocket yuklama testi (TZ 5.1: 1000 bir vaqtdagi ulanish, xabar < 500ms).
 *
 * Ishlash: har bir virtual viewer uchun mobil kirish tokeni imzolanadi
 * (VIEWER_TOKEN_SECRET bilan), POST /auth/webview orqali sessiya tokeniga almashtiriladi,
 * so'ng socket.io ulanishi ochiladi. Ulanganlar heartbeat yuboradi; bir nechtasi
 * chat xabar yuboradi va yetib borish vaqti (latency) o'lchanadi.
 *
 * Foydalanish:
 *   cd loadtest && npm install
 *   TARGET=http://localhost:4100 WEBINAR_ID=<uuid> \
 *   VIEWER_TOKEN_SECRET=<secret> COUNT=1000 RAMP_MS=20000 node index.mjs
 */
import { io } from 'socket.io-client';
import jwt from 'jsonwebtoken';

const TARGET = process.env.TARGET ?? 'http://localhost:4100';
const WEBINAR_ID = process.env.WEBINAR_ID;
const SECRET = process.env.VIEWER_TOKEN_SECRET ?? 'dev-viewer-secret';
const COUNT = parseInt(process.env.COUNT ?? '1000', 10);
const RAMP_MS = parseInt(process.env.RAMP_MS ?? '20000', 10); // ulanishlarni yoyish oynasi
const CHATTERS = parseInt(process.env.CHATTERS ?? '50', 10); // nechtasi chat yozadi
const API = `${TARGET.replace(/\/$/, '')}/api/v1`;

if (!WEBINAR_ID) {
  console.error('WEBINAR_ID kerak (mavjud, jonli vebinar id).');
  process.exit(1);
}

const stats = {
  connected: 0,
  failed: 0,
  chatSent: 0,
  latencies: [],
};

function entryToken(i) {
  return jwt.sign(
    { sub: `load_${i}`, name: `Yuk${i}`, phone: '+998900000000', webinar_id: WEBINAR_ID },
    SECRET,
    { expiresIn: '1h' },
  );
}

async function exchange(i) {
  const res = await fetch(`${API}/auth/webview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: entryToken(i), deviceType: 'loadtest' }),
  });
  if (!res.ok) throw new Error(`exchange ${res.status}`);
  return (await res.json()).sessionToken;
}

async function spawn(i) {
  try {
    const token = await exchange(i);
    const socket = io(TARGET, {
      path: '/socket.io',
      transports: ['websocket'],
      auth: { role: 'viewer', token, webinarId: WEBINAR_ID },
      reconnection: false,
    });

    socket.on('connect', () => {
      stats.connected++;
      setInterval(() => socket.connected && socket.emit('heartbeat'), 20000);

      if (i < CHATTERS) {
        setInterval(() => {
          const sentAt = Date.now();
          const marker = `lt-${i}-${sentAt}`;
          const onMsg = (m) => {
            if (m?.text?.includes(marker)) {
              stats.latencies.push(Date.now() - sentAt);
              socket.off('chat:message', onMsg);
            }
          };
          socket.on('chat:message', onMsg);
          socket.emit('chat:send', { text: `salom ${marker}` });
          stats.chatSent++;
        }, 8000);
      }
    });

    socket.on('connect_error', () => stats.failed++);
  } catch {
    stats.failed++;
  }
}

function pct(arr, p) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor((p / 100) * s.length))];
}

async function run() {
  console.log(`Ulanish: ${COUNT} ta viewer -> ${TARGET} (webinar ${WEBINAR_ID}), ${RAMP_MS}ms davomida`);
  const gap = RAMP_MS / COUNT;
  for (let i = 0; i < COUNT; i++) {
    void spawn(i);
    await new Promise((r) => setTimeout(r, gap));
  }

  setInterval(() => {
    console.log(
      `ulangan=${stats.connected} xato=${stats.failed} chat=${stats.chatSent} ` +
        `latency(ms) p50=${pct(stats.latencies, 50)} p95=${pct(stats.latencies, 95)} ` +
        `namuna=${stats.latencies.length}`,
    );
  }, 5000);
}

run();
