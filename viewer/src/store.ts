import { create } from 'zustand';
import type { Socket } from 'socket.io-client';
import {
  ChatMessageDto,
  ChatRejectReason,
  ConnectionStatus,
  CtaButtonDto,
  CtaClickResult,
  ViewersUpdate,
  WebinarState,
} from './types';
import { api, exchangeToken, setSessionToken } from './lib/api';
import { connectSocket } from './lib/socket';
import { isDemoMode, readEntry, stripTokenFromUrl } from './config';
import { demoCtas, demoWebinar, seedDemoMessages, startDemo } from './lib/demo';

const MAX_MESSAGES = 200;

interface RejectInfo {
  reason: ChatRejectReason;
  retryAfterSeconds?: number;
  at: number;
}

interface State {
  connection: ConnectionStatus;
  webinar: WebinarState | null;
  error: string | null;
  messages: ChatMessageDto[];
  pinned: ChatMessageDto | null;
  viewers: ViewersUpdate | null;
  ctas: CtaButtonDto[];
  slides: { pageNumber: number; imageUrl: string }[];
  blocked: boolean;
  reject: RejectInfo | null;
  viewerName: string;

  init: () => Promise<void>;
  sendMessage: (text: string) => void;
  clickCta: (cta: CtaButtonDto, formData?: Record<string, unknown>) => Promise<CtaClickResult>;
  dismissReject: () => void;
}

let socket: Socket | null = null;
let stopDemo: (() => void) | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

function pushMessage(list: ChatMessageDto[], m: ChatMessageDto): ChatMessageDto[] {
  const next = [...list, m];
  return next.length > MAX_MESSAGES ? next.slice(next.length - MAX_MESSAGES) : next;
}

type Set = (partial: Partial<State> | ((s: State) => Partial<State>)) => void;
type Get = () => State;

function connectRealtime(set: Set, get: Get, webinarId: string, token: string): void {
  socket?.disconnect();
  socket = connectSocket(webinarId, token);

  socket.on('connect', () => set({ connection: 'online', error: null }));
  socket.io.on('reconnect_attempt', () => set({ connection: 'reconnecting' }));

  socket.on('chat:message', (m: ChatMessageDto) =>
    set((s) => ({ messages: pushMessage(s.messages, m) })),
  );
  socket.on('chat:delete', ({ messageId }: { messageId: string }) =>
    set((s) => ({ messages: s.messages.filter((m) => m.id !== messageId) })),
  );
  socket.on('chat:pin', ({ message }: { message: ChatMessageDto | null }) =>
    set({ pinned: message }),
  );
  socket.on('chat:mode', (mode: { mode: WebinarState['chatMode']; slowSeconds: number }) =>
    set((s) => ({
      webinar: s.webinar
        ? { ...s.webinar, chatMode: mode.mode, chatSlowSeconds: mode.slowSeconds }
        : s.webinar,
    })),
  );
  socket.on('chat:rejected', (r: { reason: ChatRejectReason; retryAfterSeconds?: number }) =>
    set({ reject: { ...r, at: Date.now() } }),
  );

  socket.on('viewers:update', (v: ViewersUpdate) => set({ viewers: v }));
  socket.on('view:mode', ({ mode }: { mode: WebinarState['viewMode'] }) =>
    set((s) => ({ webinar: s.webinar ? { ...s.webinar, viewMode: mode } : s.webinar })),
  );
  socket.on(
    'slide:change',
    ({ slideIndex, imageUrl }: { slideIndex: number; imageUrl: string | null }) =>
      set((s) => {
        const slides = [...s.slides];
        if (imageUrl && !slides.some((p) => p.pageNumber === slideIndex + 1)) {
          slides.push({ pageNumber: slideIndex + 1, imageUrl });
        }
        return {
          slides,
          webinar: s.webinar ? { ...s.webinar, currentSlideIndex: slideIndex } : s.webinar,
        };
      }),
  );
  socket.on('webinar:status', ({ status }: { status: WebinarState['status'] }) =>
    set((s) => ({ webinar: s.webinar ? { ...s.webinar, status } : s.webinar })),
  );
  socket.on('stream:update', ({ videoId }: { videoId: string }) =>
    set((s) => ({ webinar: s.webinar ? { ...s.webinar, youtubeVideoId: videoId } : s.webinar })),
  );
  socket.on('cta:update', ({ activeCtas }: { activeCtas: CtaButtonDto[] }) =>
    set({ ctas: activeCtas }),
  );
  socket.on('user:blocked', () => set({ blocked: true }));

  socket.on('disconnect', () => {
    set({ connection: 'reconnecting' });
    if (heartbeatTimer) clearInterval(heartbeatTimer);
  });

  // heartbeat (TZ 4.7) — har 20 soniyada
  if (heartbeatTimer) clearInterval(heartbeatTimer);
  heartbeatTimer = setInterval(() => {
    if (socket?.connected) socket.emit('heartbeat');
  }, 20000);

  window.addEventListener('pagehide', () => socket?.disconnect());
}

export const useStore = create<State>((set, get) => ({
  connection: 'connecting',
  webinar: null,
  error: null,
  messages: [],
  pinned: null,
  viewers: null,
  ctas: [],
  slides: [],
  blocked: false,
  reject: null,
  viewerName: '',

  async init() {
    const entry = readEntry();

    // --- Demo/preview rejimi ---
    if (isDemoMode(entry)) {
      set({
        connection: 'demo',
        webinar: demoWebinar,
        ctas: demoCtas,
        messages: seedDemoMessages(),
        viewerName: 'Siz',
      });
      stopDemo?.();
      stopDemo = startDemo({
        onChat: (m) => set((s) => ({ messages: pushMessage(s.messages, m) })),
        onViewers: (v) => set({ viewers: v }),
      });
      return;
    }

    // --- Real rejim ---
    try {
      const device = /android/i.test(navigator.userAgent)
        ? 'android'
        : /iphone|ipad|ios/i.test(navigator.userAgent)
          ? 'ios'
          : 'unknown';
      const ex = await exchangeToken(entry.entryToken!, device);
      setSessionToken(ex.sessionToken);
      stripTokenFromUrl();
      set({ viewerName: ex.viewer.name });

      const [webinar, history, ctas, slides] = await Promise.all([
        api.getWebinar(ex.webinarId),
        api.getMessages(ex.webinarId).catch(() => ({ items: [], pinned: null, hasMore: false })),
        api.getActiveCtas(ex.webinarId).catch(() => []),
        api.getSlides(ex.webinarId).catch(() => ({ deckId: null, currentSlideIndex: 0, pages: [] })),
      ]);

      set({
        webinar,
        ctas,
        messages: history.items ?? [],
        pinned: history.pinned ?? null,
        slides: slides.pages ?? [],
      });

      connectRealtime(set, get, ex.webinarId, ex.sessionToken);
    } catch (e) {
      set({ connection: 'connecting', error: (e as Error).message });
    }
  },

  sendMessage(text: string) {
    const t = text.trim();
    if (!t) return;
    const { connection, viewerName } = get();

    if (connection === 'demo') {
      set((s) => ({
        messages: pushMessage(s.messages, {
          id: `me-${Date.now()}`,
          userId: 'me',
          userName: viewerName || 'Siz',
          text: t,
          isModerator: false,
          createdAt: new Date().toISOString(),
        }),
      }));
      return;
    }
    socket?.emit('chat:send', { text: t });
  },

  async clickCta(cta, formData) {
    const { connection, webinar } = get();
    if (connection === 'demo' || !webinar) {
      return { ok: true, type: cta.type, message: 'Arizangiz qabul qilindi (demo)' };
    }
    return api.clickCta(webinar.id, cta.id, formData);
  },

  dismissReject() {
    set({ reject: null });
  },
}));
