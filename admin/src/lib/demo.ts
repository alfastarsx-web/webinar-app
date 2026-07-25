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
    activeDeckId: null,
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
    activeDeckId: null,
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
    activeDeckId: null,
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

export const demoSummary = {
  uniqueViewers: 1893,
  peak: 1024,
  peakAt: new Date(Date.now() - 1200_000).toISOString(),
  avgDurationSeconds: 1380,
  totalSessions: 2140,
  chatMessages: 512,
  activeChatters: 214,
  ctaClicks: 63,
  leads: 63,
  conversionPercent: 3.3,
  retention: Array.from({ length: 20 }).map((_, i) => ({
    t: Math.round((i / 20) * 100),
    active: Math.round(900 - i * 22 + Math.sin(i) * 40),
  })),
};

export const demoViewerLog = NAMES.map((n, i) => ({
  userId: `u${i}`,
  name: n,
  phone: `+99890${String(1000000 + i * 137).slice(0, 7)}`,
  joinedAt: new Date(Date.now() - 1800_000).toISOString(),
  leftAt: i % 3 === 0 ? null : new Date(Date.now() - 200_000).toISOString(),
  totalSeconds: 600 + i * 90,
  sessions: 1 + (i % 2),
  messages: (i * 3) % 11,
  ctaClicked: i % 4 === 0,
  device: i % 2 ? 'ios' : 'android',
}));

export const demoLeads = NAMES.slice(0, 6).map((n, i) => ({
  id: `lead-${i}`,
  name: n,
  phone: `+99890${String(1000000 + i * 311).slice(0, 7)}`,
  ctaTitle: 'Kursga yoziling — 50% chegirma',
  clickedAt: new Date(Date.now() - i * 300_000).toISOString(),
  secondsSinceJoin: 600 + i * 120,
  slideIndex: 8 + i,
  formData: null,
  status: (['new', 'called', 'won', 'lost'] as const)[i % 4],
  note: null as string | null,
}));

export const demoUsers = [
  { id: 'admin', email: 'admin@webinar.uz', fullName: 'Administrator', role: 'admin', isActive: true, lastLoginAt: new Date().toISOString(), createdAt: new Date(Date.now() - 30 * 86400_000).toISOString() },
  { id: 'mod1', email: 'diyora@webinar.uz', fullName: 'Diyora Karimova', role: 'moderator', isActive: true, lastLoginAt: new Date(Date.now() - 86400_000).toISOString(), createdAt: new Date(Date.now() - 10 * 86400_000).toISOString() },
];
