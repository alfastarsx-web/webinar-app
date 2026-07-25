import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { ChatMessage } from '../infrastructure/chat-message.entity';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { ChatMode } from '../../../common/enums';
import { RealtimeBus } from '../../realtime/realtime-bus';
import { RateLimiter } from './rate-limiter';
import { ModerationService } from './moderation.service';
import { sanitizeChatText } from './text-sanitizer';

export interface SendResult {
  ok: boolean;
  reason?: 'blocked' | 'readonly' | 'disabled' | 'too_fast' | 'duplicate' | 'empty' | 'hidden';
  retryAfterSeconds?: number;
  message?: ReturnType<ChatService['serialize']>;
}

const DEFAULT_WINDOW = 5; // TZ 2.4.4: 5 soniyada 1 xabar

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(ChatMessage) private readonly messages: Repository<ChatMessage>,
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly bus: RealtimeBus,
    private readonly rateLimiter: RateLimiter,
    private readonly moderation: ModerationService,
  ) {}

  // ---- Viewer xabar yuborishi ----

  async sendViewerMessage(
    webinarId: string,
    viewer: { id: string; name: string },
    rawText: string,
  ): Promise<SendResult> {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');

    if (webinar.chatMode === ChatMode.Disabled) return { ok: false, reason: 'disabled' };
    if (webinar.chatMode === ChatMode.Readonly) return { ok: false, reason: 'readonly' };

    if (await this.moderation.isBlocked(webinarId, viewer.id)) {
      return { ok: false, reason: 'blocked' };
    }

    const text = sanitizeChatText(rawText);
    if (!text) return { ok: false, reason: 'empty' };

    const window = webinar.chatMode === ChatMode.Slow ? webinar.chatSlowSeconds : DEFAULT_WINDOW;
    const rate = await this.rateLimiter.check(webinarId, viewer.id, text, window);
    if (!rate.allowed) {
      return { ok: false, reason: rate.reason, retryAfterSeconds: rate.retryAfterSeconds };
    }

    // Taqiqlangan so'z — xabar saqlanadi (audit uchun) lekin yashiriladi, broadcast qilinmaydi
    const hidden = await this.moderation.containsBannedWord(text);

    const saved = await this.messages.save(
      this.messages.create({
        webinarId,
        userId: viewer.id,
        authorName: viewer.name,
        text,
        isModerator: false,
        isDeleted: hidden,
        deletedAt: hidden ? new Date() : null,
      }),
    );

    if (hidden) return { ok: false, reason: 'hidden' };

    const dto = this.serialize(saved);
    this.bus.toWebinar(webinarId, 'chat:message', dto);
    return { ok: true, message: dto };
  }

  // ---- Moderator xabar yuborishi (TZ 3.6.1) ----

  async sendModeratorMessage(
    webinarId: string,
    admin: { id: string; name: string },
    rawText: string,
    replyToMessageId?: string,
  ): Promise<SendResult> {
    const text = sanitizeChatText(rawText);
    if (!text) return { ok: false, reason: 'empty' };

    const saved = await this.messages.save(
      this.messages.create({
        webinarId,
        userId: admin.id,
        authorName: admin.name,
        text,
        isModerator: true,
        replyToMessageId: replyToMessageId ?? null,
      }),
    );
    const dto = this.serialize(saved);
    this.bus.toWebinar(webinarId, 'chat:message', dto);
    return { ok: true, message: dto };
  }

  // ---- E'lon (announcement, TZ 3.6.4) ----

  async announce(webinarId: string, admin: { id: string; name: string }, rawText: string): Promise<SendResult> {
    const text = sanitizeChatText(rawText);
    if (!text) return { ok: false, reason: 'empty' };
    const saved = await this.messages.save(
      this.messages.create({
        webinarId,
        userId: admin.id,
        authorName: admin.name,
        text,
        isModerator: true,
        isAnnouncement: true,
      }),
    );
    const dto = this.serialize(saved);
    this.bus.toWebinar(webinarId, 'chat:message', dto);
    return { ok: true, message: dto };
  }

  // ---- Moderatsiya amallari ----

  async deleteMessage(webinarId: string, messageId: string, adminId: string): Promise<void> {
    const msg = await this.messages.findOne({ where: { id: messageId, webinarId } });
    if (!msg) throw new NotFoundException('Xabar topilmadi');
    msg.isDeleted = true;
    msg.deletedAt = new Date();
    msg.deletedBy = adminId;
    msg.isPinned = false;
    await this.messages.save(msg);
    this.bus.toWebinar(webinarId, 'chat:delete', { messageId });
  }

  async pinMessage(webinarId: string, messageId: string): Promise<void> {
    const msg = await this.messages.findOne({ where: { id: messageId, webinarId } });
    if (!msg) throw new NotFoundException('Xabar topilmadi');
    if (msg.isDeleted) throw new ForbiddenException('O‘chirilgan xabarni qadab bo‘lmaydi');
    // Bir vaqtda bitta qadalgan xabar
    await this.messages.update({ webinarId, isPinned: true }, { isPinned: false });
    msg.isPinned = true;
    await this.messages.save(msg);
    this.bus.toWebinar(webinarId, 'chat:pin', { message: this.serialize(msg) });
  }

  async unpin(webinarId: string): Promise<void> {
    await this.messages.update({ webinarId, isPinned: true }, { isPinned: false });
    this.bus.toWebinar(webinarId, 'chat:pin', { message: null });
  }

  async setChatMode(webinarId: string, mode: ChatMode, slowSeconds?: number): Promise<void> {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    webinar.chatMode = mode;
    if (slowSeconds !== undefined) webinar.chatSlowSeconds = slowSeconds;
    await this.webinars.save(webinar);
    this.bus.toWebinar(webinarId, 'chat:mode', {
      mode,
      slowSeconds: webinar.chatSlowSeconds,
    });
  }

  // ---- Tarix (TZ 2.4.3): oxirgi 50, tepaga siljiganda yana 50 ----

  async history(webinarId: string, beforeId?: string, limit = 50) {
    const take = Math.min(100, Math.max(1, limit));
    const where: Record<string, unknown> = { webinarId, isDeleted: false };
    if (beforeId) {
      const cursor = await this.messages.findOne({ where: { id: beforeId } });
      if (cursor) where.createdAt = LessThan(cursor.createdAt);
    }
    const rows = await this.messages.find({
      where,
      order: { createdAt: 'DESC' },
      take,
    });
    const pinned = await this.messages.findOne({ where: { webinarId, isPinned: true, isDeleted: false } });
    return {
      items: rows.reverse().map((m) => this.serialize(m)),
      pinned: pinned ? this.serialize(pinned) : null,
      hasMore: rows.length === take,
    };
  }

  serialize(m: ChatMessage) {
    return {
      id: m.id,
      userId: m.userId,
      userName: m.authorName,
      text: m.text,
      isModerator: m.isModerator,
      isAnnouncement: m.isAnnouncement,
      isPinned: m.isPinned,
      replyToMessageId: m.replyToMessageId,
      createdAt: m.createdAt,
    };
  }
}
