import type { CtaButtonDto, ChatMessageDto, ViewersUpdate, WebinarState } from '../types';

/**
 * Demo/preview rejimi — backend ulanmaganda sahifa "jonli" ko'rinishi uchun.
 * Bu faqat dizayn ko'rigi, real ma'lumot emas.
 */

export const demoWebinar: WebinarState = {
  id: 'demo',
  title: 'Ingliz tilini 0 dan B2 gacha: real yo‘l xaritasi',
  description: 'Jonli vebinar — amaliy metodika va savol-javob',
  speakerName: 'Sardor Xudoyberdiyev',
  speakerTitle: 'MyTeacher asoschisi',
  speakerPhotoUrl: null,
  youtubeVideoId: 'dQw4w9WgXcQ',
  scheduledAt: null,
  status: 'live',
  viewMode: 'video',
  currentSlideIndex: 0,
  activeDeckId: null,
  chatMode: 'open',
  chatSlowSeconds: 30,
  videoControlMode: 'strict',
  accessOpen: true,
};

export const demoCtas: CtaButtonDto[] = [
  {
    id: 'cta-demo-1',
    title: 'Kursga yoziling — 50% chegirma 🎁',
    type: 'lead',
    style: 'primary',
    position: 'floating',
    formSchema: null,
  },
];

const NAMES = [
  'Muhayyo', 'Akmal', 'Sobir', 'Shomurod', 'Diyora', 'Jasur', 'Malika',
  'Bekzod', 'Nilufar', 'Aziz', 'Kamola', 'Rustam', 'Gulnora', 'Otabek', 'Sevara',
];

const MESSAGES = [
  'Assalomu alaykum ☺️',
  'Ovoz keliyaptimi?',
  'Zo‘r dars, rahmat!',
  'Savol bor edi 🙋',
  'B2 gacha qancha vaqt ketadi?',
  'Grammatikani qanday mustahkamlaymiz?',
  'Materiallar beriladimi?',
  'Juda foydali 🔥',
  'Toshkentdan salom!',
  'Chegirma bugun tugaydimi?',
  'Rahmat ustoz 🙏',
  'Keyingi vebinar qachon?',
];

interface DemoHandlers {
  onChat: (m: ChatMessageDto) => void;
  onViewers: (v: ViewersUpdate) => void;
}

function rand<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function seedDemoMessages(): ChatMessageDto[] {
  const now = Date.now();
  const out: ChatMessageDto[] = [];
  for (let i = 0; i < 8; i++) {
    out.push({
      id: `seed-${i}`,
      userId: `u-${i}`,
      userName: rand(NAMES),
      text: rand(MESSAGES),
      isModerator: false,
      createdAt: new Date(now - (8 - i) * 9000).toISOString(),
    });
  }
  out.push({
    id: 'seed-mod',
    userId: 'mod',
    userName: 'Sardor',
    text: 'Savollaringizni yozing — efir oxirida javob beraman 👇',
    isModerator: true,
    createdAt: new Date(now - 5000).toISOString(),
  });
  return out;
}

/** Davriy demo hodisalar. To'xtatish funksiyasini qaytaradi. */
export function startDemo(handlers: DemoHandlers): () => void {
  let total = 1247;
  let counter = 0;

  const chatTimer = setInterval(() => {
    handlers.onChat({
      id: `demo-${Date.now()}`,
      userId: `u-${Math.random()}`,
      userName: rand(NAMES),
      text: rand(MESSAGES),
      isModerator: Math.random() < 0.12,
      createdAt: new Date().toISOString(),
    });
  }, 3500);

  const viewersTimer = setInterval(() => {
    counter++;
    total += Math.floor(Math.random() * 9) - 3;
    total = Math.max(800, total);
    const names = [...NAMES].sort(() => Math.random() - 0.5).slice(0, 5);
    handlers.onViewers({ real: 40 + (counter % 7), extra: total - 45, total, names });
  }, 4000);

  // Boshlang'ich tomoshabinlar
  handlers.onViewers({
    real: 42,
    extra: total - 42,
    total,
    names: [...NAMES].sort(() => Math.random() - 0.5).slice(0, 5),
  });

  return () => {
    clearInterval(chatTimer);
    clearInterval(viewersTimer);
  };
}
