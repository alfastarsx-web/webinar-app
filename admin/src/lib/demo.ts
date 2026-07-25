import type { ChatMessage, CtaButton, Stats, Webinar } from '../types';

/** Demo rejim — backend ulanmaganda panelni ko'rsatish uchun. Faqat dizayn ko'rigi. */

export const demoWebinars: Webinar[] = [
  {
    id: 'demo-live',
    title: 'Ingliz tilini 0 dan B2 gacha: real yo‘l xaritasi',
    description: 'Jonli vebinar',
    speakerName: 'Sardor Xudoyberdiyev',
    speakerTitle: 'MyTeacher asoschisi',
    youtubeVideoId: 'dQw4w9WgXcQ',
    scheduledAt: new Date(Date.now() - 3600_000).toISOString(),
    startedAt: new Date(Date.now() - 1500_000).toISOString(),
    endedAt: null,
    status: 'live',
    viewMode: 'video',
    currentSlideIndex: 11,
    chatMode: 'open',
    chatSlowSeconds: 30,
    viewersExtra: 400,
    viewersNamesCount: 12,
    videoControlMode: 'strict',
    accessOpen: true,
    joinAnnounce: true,
    createdAt: new Date(Date.now() - 86400_000).toISOString(),
  },
  {
    id: 'demo-scheduled',
    title: 'IELTS Speaking: 7.0 ga tayyorgarlik',
    description: null,
    speakerName: 'Diyora Karimova',
    speakerTitle: 'IELTS 8.5',
    youtubeVideoId: null,
    scheduledAt: new Date(Date.now() + 2 * 86400_000).toISOString(),
    startedAt: null,
    endedAt: null,
    status: 'scheduled',
    viewMode: 'video',
    currentSlideIndex: 0,
    chatMode: 'open',
    chatSlowSeconds: 30,
    viewersExtra: 0,
    viewersNamesCount: 12,
    videoControlMode: 'strict',
    accessOpen: true,
    joinAnnounce: false,
    createdAt: new Date(Date.now() - 2 * 86400_000).toISOString(),
  },
  {
    id: 'demo-ended',
    title: 'Grammatika intensiv: 10 kunlik marafon',
    description: null,
    speakerName: 'Sardor Xudoyberdiyev',
    speakerTitle: null,
    youtubeVideoId: 'abc12345678',
    scheduledAt: new Date(Date.now() - 7 * 86400_000).toISOString(),
    startedAt: new Date(Date.now() - 7 * 86400_000).toISOString(),
    endedAt: new Date(Date.now() - 7 * 86400_000 + 5400_000).toISOString(),
    status: 'ended',
    viewMode: 'video',
    currentSlideIndex: 34,
    chatMode: 'open',
    chatSlowSeconds: 30,
    viewersExtra: 350,
    viewersNamesCount: 12,
    videoControlMode: 'strict',
    accessOpen: false,
    joinAnnounce: false,
    createdAt: new Date(Date.now() - 8 * 86400_000).toISOString(),
  },
];

export const demoCtas: CtaButton[] = [
  { id: 'c1', title: 'Kursga yoziling — 50% chegirma', type: 'lead', isActive: true, style: 'primary', position: 'floating', sortOrder: 0 },
  { id: 'c2', title: 'Bepul darslik oling', type: 'link', isActive: false, style: 'secondary', position: 'under_video', sortOrder: 1 },
];

const NAMES = ['Muhayyo', 'Akmal', 'Sobir', 'Diyora', 'Jasur', 'Malika', 'Bekzod', 'Nilufar', 'Aziz', 'Kamola'];
const MSGS = ['Ovoz keliyaptimi?', 'Zo‘r dars!', 'Savol bor edi 🙋', 'B2 gacha qancha vaqt?', 'Rahmat 🙏', 'Materiallar beriladimi?', 'Chegirma tugadimi?', 'Juda foydali 🔥'];
const rand = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function demoChatSeed(): ChatMessage[] {
  const now = Date.now();
  return Array.from({ length: 12 }).map((_, i) => ({
    id: `s${i}`,
    userId: `u${i}`,
    userName: rand(NAMES),
    text: rand(MSGS),
    isModerator: false,
    createdAt: new Date(now - (12 - i) * 8000).toISOString(),
  }));
}

export function startDemoLive(handlers: {
  onChat: (m: ChatMessage) => void;
  onStats: (s: Stats) => void;
}): () => void {
  let total = 1247;
  const chat = setInterval(() => {
    handlers.onChat({
      id: `d${Date.now()}`,
      userId: `u${Math.random()}`,
      userName: rand(NAMES),
      text: rand(MSGS),
      isModerator: false,
      createdAt: new Date().toISOString(),
    });
  }, 3000);
  const stats = setInterval(() => {
    total += Math.floor(Math.random() * 7) - 2;
    handlers.onStats({
      real: 847 + (Math.floor(Math.random() * 20) - 10),
      extra: 400,
      total,
      messages: 300 + Math.floor(Math.random() * 5),
      ctaClicks: 63,
      leads: 58,
    });
  }, 2500);
  handlers.onStats({ real: 847, extra: 400, total, messages: 312, ctaClicks: 63, leads: 58 });
  return () => {
    clearInterval(chat);
    clearInterval(stats);
  };
}

export const isDemo = () => !getRefresh();
function getRefresh() {
  return localStorage.getItem('wa_refresh');
}
