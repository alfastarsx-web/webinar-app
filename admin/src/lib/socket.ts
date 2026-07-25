import { io, Socket } from 'socket.io-client';

/** Admin sifatida real-time ulanish (TZ 4.3). Adminlar `webinar:{id}:admins` xonasiga qo'shiladi. */
export function connectAdminSocket(webinarId: string, accessToken: string): Socket {
  return io('/', {
    path: '/socket.io',
    transports: ['websocket'],
    auth: { role: 'admin', token: accessToken, webinarId },
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 30000,
  });
}

export type { Socket };
