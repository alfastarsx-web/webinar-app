import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { TokenService } from '../auth/application/token.service';
import { ChatService } from '../chat/application/chat.service';
import { ModerationService } from '../chat/application/moderation.service';
import { CtaService } from '../cta/application/cta.service';
import { WebinarsService } from '../webinars/application/webinars.service';
import { SlidesService } from '../slides/application/slides.service';
import { SessionsService } from '../sessions/application/sessions.service';
import { ViewMode } from '../../common/enums';
import { PresenceService } from './presence.service';
import { ViewersService } from './viewers.service';
import { RealtimeBus } from './realtime-bus';

type SocketRole = 'viewer' | 'admin';

interface SocketState {
  role: SocketRole;
  userId: string;
  name: string;
  webinarId: string;
}

/**
 * Vebinar real-time gateway (TZ 4.3).
 * handshake.auth = { role: 'viewer'|'admin', token, webinarId }.
 * Xona'lar: webinar:{id} (hammaga), webinar:{id}:admins (adminlar),
 * webinar:{id}:user:{userId} (shaxsiy — user:blocked uchun).
 */
@WebSocketGateway({ cors: true })
export class WebinarGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server: Server;
  private readonly logger = new Logger('WebinarGateway');
  private readonly state = new Map<string, SocketState>();

  constructor(
    private readonly tokens: TokenService,
    private readonly presence: PresenceService,
    private readonly viewers: ViewersService,
    private readonly chat: ChatService,
    private readonly moderation: ModerationService,
    private readonly cta: CtaService,
    private readonly webinars: WebinarsService,
    private readonly slides: SlidesService,
    private readonly sessions: SessionsService,
    private readonly bus: RealtimeBus,
  ) {}

  afterInit(server: Server): void {
    // Feature servislari shu Server orqali broadcast qiladi
    this.bus.setServer(server);
  }

  async handleConnection(client: Socket): Promise<void> {
    try {
      const { role, token, webinarId } = client.handshake.auth ?? {};
      if (!token || !webinarId) throw new Error('auth to’liq emas');

      const st = this.authenticate(role, token, webinarId);
      this.state.set(client.id, st);

      client.join(this.room(st.webinarId));
      if (st.role === 'admin') {
        client.join(this.adminRoom(st.webinarId));
      } else {
        client.join(this.userRoom(st.webinarId, st.userId));
        const { isNew } = await this.presence.heartbeat(st.webinarId, st.userId, st.name);
        if (isNew) {
          const ip = client.handshake.address;
          const ua = client.handshake.headers['user-agent'];
          await this.sessions.open(st.webinarId, st.userId, ip, ua);
          await this.onViewerJoined(st);
        }
      }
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
      await this.sessions.close(st.webinarId, st.userId);
      // Adminlarga foydalanuvchi chiqib ketdi (ishtirokchilar ro'yxatini yangilash uchun)
      this.bus.toAdmins(st.webinarId, 'admin:user_left', { userId: st.userId, name: st.name });
    }
    this.state.delete(client.id);
  }

  // --- Mijozdan serverga (TZ 4.3) ---

  @SubscribeMessage('heartbeat')
  async onHeartbeat(@ConnectedSocket() client: Socket): Promise<void> {
    const st = this.requireViewer(client);
    if (st) await this.presence.heartbeat(st.webinarId, st.userId, st.name);
  }

  @SubscribeMessage('chat:send')
  async onChatSend(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { text?: string },
  ): Promise<void> {
    const st = this.state.get(client.id);
    if (!st || !body?.text) return;

    const result =
      st.role === 'admin'
        ? await this.chat.sendModeratorMessage(st.webinarId, { id: st.userId, name: st.name }, body.text)
        : await this.chat.sendViewerMessage(st.webinarId, { id: st.userId, name: st.name }, body.text);

    if (!result.ok) {
      // Faqat yuboruvchiga sabab qaytariladi (blok, slow mode, yashirilgan va h.k.)
      client.emit('chat:rejected', {
        reason: result.reason,
        retryAfterSeconds: result.retryAfterSeconds,
      });
    }
  }

  @SubscribeMessage('cta:click')
  async onCtaClick(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { ctaId?: string; formData?: unknown },
  ): Promise<void> {
    const st = this.requireViewer(client);
    if (!st || !body?.ctaId) return;
    const res = await this.cta.recordClick(
      st.webinarId,
      body.ctaId,
      { id: st.userId, name: st.name },
      body.formData,
    );
    client.emit('cta:result', res);
  }

  // admin:* — faqat adminlar (TZ 4.3 "Muhim": viewer yubora olmaydi)

  @SubscribeMessage('admin:viewers_extra')
  async onAdminViewersExtra(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { extra?: number },
  ): Promise<void> {
    const st = this.requireAdmin(client);
    if (!st || typeof body?.extra !== 'number') return;
    await this.viewers.setExtra(st.webinarId, body.extra);
  }

  @SubscribeMessage('admin:view_mode')
  async onAdminViewMode(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { mode?: ViewMode },
  ): Promise<void> {
    const st = this.requireAdmin(client);
    if (!st || !body?.mode) return;
    await this.webinars.setViewMode(st.webinarId, body.mode);
  }

  @SubscribeMessage('admin:delete_message')
  async onAdminDeleteMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { messageId?: string },
  ): Promise<void> {
    const st = this.requireAdmin(client);
    if (!st || !body?.messageId) return;
    await this.chat.deleteMessage(st.webinarId, body.messageId, st.userId);
  }

  @SubscribeMessage('admin:block_user')
  async onAdminBlockUser(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { userId?: string; reason?: string },
  ): Promise<void> {
    const st = this.requireAdmin(client);
    if (!st || !body?.userId) return;
    await this.moderation.block(st.webinarId, body.userId, st.userId, body.reason);
  }

  @SubscribeMessage('admin:slide')
  async onAdminSlide(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { slideIndex?: number; deckId?: string },
  ): Promise<void> {
    const st = this.requireAdmin(client);
    if (!st || typeof body?.slideIndex !== 'number') return;
    await this.slides.goToSlide(st.webinarId, body.slideIndex, body.deckId).catch(() => {});
  }

  // --- Ichki yordamchilar ---

  private async onViewerJoined(st: SocketState): Promise<void> {
    // Adminlarga yangi foydalanuvchi (TZ 4.3 admin:user_joined)
    this.bus.toAdmins(st.webinarId, 'admin:user_joined', {
      userId: st.userId,
      name: st.name,
    });
    // Chatda "qo'shildi" tizim xabari (TZ 2.5.5) — konfiguratsiya bilan
    try {
      const webinar = await this.webinars.getOrFail(st.webinarId);
      if (webinar.joinAnnounce) {
        this.bus.toWebinar(st.webinarId, 'chat:message', {
          id: null,
          system: true,
          userName: st.name,
          text: `${st.name} vebinarga qo‘shildi`,
          createdAt: new Date().toISOString(),
        });
      }
    } catch {
      /* vebinar topilmasa e'lon yubormaymiz */
    }
  }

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

  private userRoom(webinarId: string, userId: string): string {
    return `webinar:${webinarId}:user:${userId}`;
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
