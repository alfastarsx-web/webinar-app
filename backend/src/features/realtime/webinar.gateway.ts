import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TokenService } from '../auth/application/token.service';
import { PresenceService } from './presence.service';

type SocketRole = 'viewer' | 'admin';

interface SocketState {
  role: SocketRole;
  userId: string;
  name: string;
  webinarId: string;
}

/**
 * Vebinar real-time gateway (TZ 4.3).
 *
 * Ulanish: socket.handshake.auth = { role, token, webinarId }.
 * Xona (room) = `webinar:{id}`; adminlar uchun alohida `webinar:{id}:admins`.
 *
 * Poydevor bosqichi: ulanish autentifikatsiyasi, room'lar, heartbeat va presence.
 * Chat, slayd, CTA hodisalarining to'liq mantig'i 2-bosqichda (real-time yadro) qo'shiladi —
 * handler'lar rol tekshiruvi bilan tayyor turibdi (admin:* hodisalarni viewer yubora olmaydi).
 */
@WebSocketGateway({ cors: true })
export class WebinarGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;
  private readonly logger = new Logger('WebinarGateway');
  private readonly state = new Map<string, SocketState>();

  constructor(
    private readonly tokens: TokenService,
    private readonly presence: PresenceService,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const { role, token, webinarId } = client.handshake.auth ?? {};
      if (!token || !webinarId) throw new Error('auth to’liq emas');

      const st = this.authenticate(role, token, webinarId);
      this.state.set(client.id, st);

      client.join(this.room(st.webinarId));
      if (st.role === 'admin') client.join(this.adminRoom(st.webinarId));

      if (st.role === 'viewer') {
        await this.presence.heartbeat(st.webinarId, st.userId);
      }
      this.logger.debug(`${st.role} ulandi: ${st.name} → ${st.webinarId}`);
    } catch (e) {
      this.logger.debug(`Ulanish rad etildi: ${(e as Error).message}`);
      client.emit('error', { message: 'Autentifikatsiya xatosi' });
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const st = this.state.get(client.id);
    if (st && st.role === 'viewer') {
      await this.presence.leave(st.webinarId, st.userId);
    }
    this.state.delete(client.id);
  }

  // --- Mijozdan serverga (TZ 4.3) ---

  @SubscribeMessage('heartbeat')
  async onHeartbeat(@ConnectedSocket() client: Socket): Promise<void> {
    const st = this.requireViewer(client);
    if (st) await this.presence.heartbeat(st.webinarId, st.userId);
  }

  @SubscribeMessage('chat:send')
  onChatSend(@ConnectedSocket() client: Socket, @MessageBody() _body: { text: string }): void {
    // 2-bosqich: rate-limit, stop-words, XSS escape, DB'ga saqlash, room'ga broadcast
    this.requireAuthed(client);
  }

  @SubscribeMessage('cta:click')
  onCtaClick(@ConnectedSocket() client: Socket): void {
    // 2-bosqich: lead yozish, admin statistikasini yangilash
    this.requireViewer(client);
  }

  // admin:* hodisalar — faqat adminlar (TZ 4.3 "Muhim" sharti)
  @SubscribeMessage('admin:slide')
  onAdminSlide(@ConnectedSocket() client: Socket): void {
    this.requireAdmin(client);
  }

  @SubscribeMessage('admin:view_mode')
  onAdminViewMode(@ConnectedSocket() client: Socket): void {
    this.requireAdmin(client);
  }

  @SubscribeMessage('admin:viewers_extra')
  onAdminViewersExtra(@ConnectedSocket() client: Socket): void {
    this.requireAdmin(client);
  }

  // --- Serverdan mijozga broadcast yordamchilari (boshqa servislar chaqiradi) ---

  emitToWebinar(webinarId: string, event: string, payload: unknown): void {
    this.server.to(this.room(webinarId)).emit(event, payload);
  }

  emitToAdmins(webinarId: string, event: string, payload: unknown): void {
    this.server.to(this.adminRoom(webinarId)).emit(event, payload);
  }

  // --- Ichki yordamchilar ---

  private authenticate(role: string, token: string, webinarId: string): SocketState {
    if (role === 'admin') {
      const p = this.tokens.verifyAdminAccess(token);
      return { role: 'admin', userId: p.sub, name: p.email, webinarId };
    }
    const p = this.tokens.verifyViewerSession(token);
    if (p.webinarId !== webinarId) throw new Error('webinar mos kelmadi');
    return { role: 'viewer', userId: p.sub, name: p.name, webinarId };
  }

  private room(webinarId: string): string {
    return `webinar:${webinarId}`;
  }

  private adminRoom(webinarId: string): string {
    return `webinar:${webinarId}:admins`;
  }

  private requireAuthed(client: Socket): SocketState | null {
    return this.state.get(client.id) ?? null;
  }

  private requireViewer(client: Socket): SocketState | null {
    const st = this.state.get(client.id);
    return st && st.role === 'viewer' ? st : null;
  }

  private requireAdmin(client: Socket): SocketState | null {
    const st = this.state.get(client.id);
    if (!st || st.role !== 'admin') {
      client.emit('error', { message: 'Ruxsat yo’q' });
      return null;
    }
    return st;
  }
}
