import { create } from 'zustand';
import type { Socket } from 'socket.io-client';
import type { ChatMessage, CtaButton, Stats, ViewMode, ChatMode, Webinar } from '../types';
import { api, currentAccessToken } from '../lib/api';
import { connectAdminSocket } from '../lib/socket';
import {
  demoChatSeed,
  demoCtas,
  demoWebinars,
  startDemoLive,
} from '../lib/demo';

const MAX = 300;

export interface DeckDto {
  id: string;
  originalFilename: string;
  pageCount: number;
  processedPages: number;
  processingStatus: 'pending' | 'processing' | 'ready' | 'failed';
  createdAt: string;
}

// Demo slaydlar — data URI SVG (tarmoqsiz)
function demoSlide(n: number): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='1280' height='720'><rect width='100%' height='100%' fill='#1a1c28'/><text x='50%' y='50%' fill='#7c6cff' font-size='120' font-family='sans-serif' text-anchor='middle' dominant-baseline='middle'>Slayd ${n}</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
const DEMO_DECK: DeckDto = {
  id: 'demo-deck',
  originalFilename: 'prezentatsiya.pdf',
  pageCount: 34,
  processedPages: 34,
  processingStatus: 'ready',
  createdAt: new Date().toISOString(),
};
const DEMO_PAGES = Array.from({ length: 34 }).map((_, i) => ({
  pageNumber: i + 1,
  imageUrl: demoSlide(i + 1),
}));

interface LiveState {
  demo: boolean;
  connection: 'connecting' | 'online' | 'reconnecting';
  webinar: Webinar | null;
  messages: ChatMessage[];
  pinned: ChatMessage | null;
  stats: Stats | null;
  ctas: CtaButton[];
  decks: DeckDto[];
  activeDeck: DeckDto | null;
  slidePages: { pageNumber: number; imageUrl: string }[];
  slideIndex: number;

  load: (webinarId: string, demo: boolean) => Promise<void>;
  cleanup: () => void;

  loadDecks: () => Promise<void>;
  uploadDeck: (file: File) => Promise<void>;
  selectDeck: (deckId: string) => Promise<void>;
  gotoSlide: (index: number) => void;

  sendModerator: (text: string) => void;
  announce: (text: string) => void;
  deleteMessage: (id: string) => void;
  pin: (id: string) => void;
  unpin: () => void;
  blockUser: (userId: string, reason?: string) => void;
  setChatMode: (mode: ChatMode) => void;
  setViewMode: (mode: ViewMode) => void;
  setExtra: (extra: number) => void;
  toggleCta: (ctaId: string, isActive: boolean) => void;
  start: () => Promise<void>;
  end: () => Promise<void>;
}

let socket: Socket | null = null;
let stopDemo: (() => void) | null = null;

const push = (list: ChatMessage[], m: ChatMessage) => {
  const n = [...list, m];
  return n.length > MAX ? n.slice(n.length - MAX) : n;
};

export const useLive = create<LiveState>((set, get) => ({
  demo: false,
  connection: 'connecting',
  webinar: null,
  messages: [],
  pinned: null,
  stats: null,
  ctas: [],
  decks: [],
  activeDeck: null,
  slidePages: [],
  slideIndex: 0,

  async load(webinarId, demo) {
    set({ demo, connection: 'connecting', messages: [], pinned: null, stats: null, decks: [], activeDeck: null, slidePages: [] });

    if (demo) {
      const webinar = demoWebinars.find((w) => w.id === webinarId) ?? demoWebinars[0];
      set({
        webinar,
        ctas: demoCtas,
        messages: demoChatSeed(),
        connection: 'online',
        decks: [DEMO_DECK],
        activeDeck: DEMO_DECK,
        slidePages: DEMO_PAGES,
        slideIndex: webinar.currentSlideIndex,
      });
      stopDemo?.();
      stopDemo = startDemoLive({
        onChat: (m) => set((s) => ({ messages: push(s.messages, m) })),
        onStats: (st) => set({ stats: st }),
      });
      return;
    }

    const [webinar, history, ctas] = await Promise.all([
      api.getWebinar(webinarId),
      api.chatHistory(webinarId).catch(() => ({ items: [], pinned: null, hasMore: false })),
      api.listCtas(webinarId).catch(() => []),
    ]);
    set({ webinar, ctas, messages: history.items, pinned: history.pinned, slideIndex: webinar.currentSlideIndex });
    connectSocket(set, webinarId);
    void (async () => {
      await useLive.getState().loadDecks();
    })();
  },

  cleanup() {
    socket?.disconnect();
    socket = null;
    stopDemo?.();
    stopDemo = null;
  },

  async loadDecks() {
    const { demo, webinar } = get();
    if (demo || !webinar) return;
    const decks = await api.listDecks(webinar.id).catch(() => []);
    set({ decks });
    const ready = decks.find((d: DeckDto) => d.id === webinar.activeDeckId) ??
      decks.find((d: DeckDto) => d.processingStatus === 'ready');
    if (ready) await get().selectDeck(ready.id);
  },

  async uploadDeck(file) {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) {
      set({ decks: [DEMO_DECK], activeDeck: DEMO_DECK, slidePages: DEMO_PAGES });
      return;
    }
    await api.uploadDeck(webinar.id, file).catch(() => {});
    await get().loadDecks();
  },

  async selectDeck(deckId) {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) {
      set({ activeDeck: DEMO_DECK, slidePages: DEMO_PAGES });
      return;
    }
    const deck = await api.getDeck(webinar.id, deckId).catch(() => null);
    if (deck) set({ activeDeck: deck, slidePages: deck.pages ?? [] });
  },

  gotoSlide(index) {
    const { demo, webinar, activeDeck, slidePages } = get();
    if (!webinar || !activeDeck) return;
    const idx = Math.max(0, Math.min(index, slidePages.length - 1));
    set({ slideIndex: idx });
    if (demo) return;
    api.gotoSlide(webinar.id, idx, activeDeck.id).catch(() => {});
  },

  sendModerator(text) {
    const { demo, webinar } = get();
    if (!webinar || !text.trim()) return;
    if (demo) {
      set((s) => ({
        messages: push(s.messages, {
          id: `m${Date.now()}`,
          userId: 'mod',
          userName: 'Moderator',
          text,
          isModerator: true,
          createdAt: new Date().toISOString(),
        }),
      }));
      return;
    }
    api.sendModerator(webinar.id, text).catch(() => {});
  },

  announce(text) {
    const { demo, webinar } = get();
    if (!webinar || !text.trim()) return;
    if (demo) {
      set((s) => ({
        messages: push(s.messages, {
          id: `a${Date.now()}`,
          userId: 'mod',
          userName: 'Moderator',
          text,
          isModerator: true,
          isAnnouncement: true,
          createdAt: new Date().toISOString(),
        }),
      }));
      return;
    }
    api.announce(webinar.id, text).catch(() => {});
  },

  deleteMessage(id) {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) {
      set((s) => ({ messages: s.messages.filter((m) => m.id !== id) }));
      return;
    }
    api.deleteMessage(webinar.id, id).catch(() => {});
  },

  pin(id) {
    const { demo, webinar, messages } = get();
    if (!webinar) return;
    if (demo) {
      set({ pinned: messages.find((m) => m.id === id) ?? null });
      return;
    }
    api.pinMessage(webinar.id, id).catch(() => {});
  },

  unpin() {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) return set({ pinned: null });
    api.unpin(webinar.id).catch(() => {});
  },

  blockUser(userId, reason) {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) {
      set((s) => ({ messages: s.messages.filter((m) => m.userId !== userId) }));
      return;
    }
    api.blockUser(webinar.id, userId, reason).catch(() => {});
  },

  setChatMode(mode) {
    const { demo, webinar } = get();
    if (!webinar) return;
    set({ webinar: { ...webinar, chatMode: mode } });
    if (!demo) api.setChatMode(webinar.id, mode).catch(() => {});
  },

  setViewMode(mode) {
    const { demo, webinar } = get();
    if (!webinar) return;
    set({ webinar: { ...webinar, viewMode: mode } });
    if (!demo) api.updateWebinar(webinar.id, { viewMode: mode }).catch(() => {});
  },

  setExtra(extra) {
    const { demo, webinar } = get();
    if (!webinar) return;
    set({ webinar: { ...webinar, viewersExtra: extra } });
    if (!demo) api.updateWebinar(webinar.id, { viewersExtra: extra }).catch(() => {});
  },

  toggleCta(ctaId, isActive) {
    const { demo, webinar, ctas } = get();
    if (!webinar) return;
    set({ ctas: ctas.map((c) => (c.id === ctaId ? { ...c, isActive } : c)) });
    if (!demo) api.toggleCta(webinar.id, ctaId, isActive).catch(() => {});
  },

  async start() {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) return set({ webinar: { ...webinar, status: 'live' } });
    const w = await api.startWebinar(webinar.id);
    set({ webinar: w });
  },

  async end() {
    const { demo, webinar } = get();
    if (!webinar) return;
    if (demo) return set({ webinar: { ...webinar, status: 'ended' } });
    const w = await api.endWebinar(webinar.id);
    set({ webinar: w });
  },
}));

type Set = (p: Partial<LiveState> | ((s: LiveState) => Partial<LiveState>)) => void;

function connectSocket(set: Set, webinarId: string) {
  const token = currentAccessToken();
  if (!token) return;
  socket?.disconnect();
  socket = connectAdminSocket(webinarId, token);

  socket.on('connect', () => set({ connection: 'online' }));
  socket.on('disconnect', () => set({ connection: 'reconnecting' }));
  socket.on('chat:message', (m: ChatMessage) => set((s) => ({ messages: push(s.messages, m) })));
  socket.on('chat:delete', ({ messageId }: { messageId: string }) =>
    set((s) => ({ messages: s.messages.filter((m) => m.id !== messageId) })),
  );
  socket.on('chat:pin', ({ message }: { message: ChatMessage | null }) => set({ pinned: message }));
  socket.on('admin:stats', (st: Stats) => set({ stats: st }));
  socket.on('viewers:update', (v: { real: number; extra: number; total: number }) =>
    set((s) => ({ stats: s.stats ? { ...s.stats, ...v } : { ...v, messages: 0, ctaClicks: 0, leads: 0 } })),
  );
  socket.on('cta:update', ({ activeCtas }: { activeCtas: CtaButton[] }) => {
    // faol holatni sinxronlash uchun to'liq ro'yxatni qayta olamiz
    api.listCtas(webinarId).then((list) => set({ ctas: list })).catch(() => {});
  });
  socket.on('slide:change', ({ slideIndex }: { slideIndex: number }) => set({ slideIndex }));
  socket.on('deck:ready', () => {
    void useLive.getState().loadDecks();
  });
  socket.on('deck:failed', ({ message }: { message: string }) => {
    // konvertatsiya xatosi — decks ro'yxatini yangilaymiz (status failed ko'rinadi)
    void useLive.getState().loadDecks();
    console.warn('Deck konvertatsiya xatosi:', message);
  });
}
