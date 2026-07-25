import { io, Socket } from 'socket.io-client';

/**
 * Vebinar real-time ulanishi (TZ 4.3). Avtomatik qayta ulanish
 * (1s → 2s → 4s → 8s, max 30s — TZ 5.2) socket.io ichida sozlangan.
 */
export function connectSocket(webinarId: string, token: string): Socket {
  const socket = io('/', {
    path: '/socket.io',
    transports: ['websocket'],
    auth: { role: 'viewer', token, webinarId },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
    randomizationFactor: 0.3,
  });
  return socket;
}

export type { Socket };
