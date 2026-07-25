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

interface LiveState {
  demo: boolean;
  connection: 'connecting' | 'online' | 'reconnecting';
  webinar: Webinar | null;
  messages: ChatMessage[];
  pinned: ChatMessage | null;
  stats: Stats | null;
  ctas: CtaButton[];

  load: (webinarId: string, demo: boolean) => Promise<void>;
  cleanup: () => void;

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

  async load(webinarId, demo) {
    set({ demo, connection: 'connecting', messages: [], pinned: null, stats: null });

    if (demo) {
      const webinar = demoWebinars.find((w) => w.id === webinarId) ?? demoWebinars[0];
      set({
        webinar,
        ctas: demoCtas,
        messages: demoChatSeed(),
        connection: 'online',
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
    set({ webinar, ctas, messages: history.items, pinned: history.pinned });
    connectSocket(set, webinarId);
  },

  cleanup() {
    socket?.disconnect();
    socket = null;
    stopDemo?.();
    stopDemo = null;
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
}
