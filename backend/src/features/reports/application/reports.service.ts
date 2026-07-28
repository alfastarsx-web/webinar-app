import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { WebinarSession } from '../../sessions/infrastructure/webinar-session.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { ChatMessage } from '../../chat/infrastructure/chat-message.entity';
import { CtaClick } from '../../cta/infrastructure/cta-click.entity';
import { CtaButton } from '../../cta/infrastructure/cta-button.entity';
import { LeadStatus } from '../../../common/enums';

export interface LeadRow {
  id: string;
  name: string | null;
  phone: string | null;
  ctaTitle: string;
  clickedAt: Date;
  secondsSinceJoin: number | null;
  slideIndex: number | null;
  formData: unknown;
  status: LeadStatus;
  note: string | null;
}

export interface AllLeadRow extends LeadRow {
  webinarId: string;
  webinarTitle: string;
}

export interface ViewerLogRow {
  userId: string;
  name: string;
  phone: string | null;
  joinedAt: Date | null;
  leftAt: Date | null;
  totalSeconds: number;
  sessions: number;
  messages: number;
  ctaClicked: boolean;
  device: string;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    @InjectRepository(WebinarSession) private readonly sessions: Repository<WebinarSession>,
    @InjectRepository(WebinarUser) private readonly users: Repository<WebinarUser>,
    @InjectRepository(ChatMessage) private readonly messages: Repository<ChatMessage>,
    @InjectRepository(CtaClick) private readonly clicks: Repository<CtaClick>,
    @InjectRepository(CtaButton) private readonly ctas: Repository<CtaButton>,
  ) {}

  private async getWebinar(id: string): Promise<Webinar> {
    const w = await this.webinars.findOne({ where: { id } });
    if (!w) throw new NotFoundException('Vebinar topilmadi');
    return w;
  }

  // ---- Umumiy hisobot (TZ 3.8.1) ----
  async summary(webinarId: string) {
    const webinar = await this.getWebinar(webinarId);
    const sessions = await this.sessions.find({ where: { webinarId } });

    const uniqueViewers = new Set(sessions.map((s) => s.userId)).size;
    const now = Date.now();
    const durations = sessions.map((s) =>
      s.durationSeconds > 0
        ? s.durationSeconds
        : Math.max(0, Math.floor((now - s.joinedAt.getTime()) / 1000)),
    );
    const avgDuration = durations.length
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;

    const [chatMessages, ctaClicks] = await Promise.all([
      this.messages.count({ where: { webinarId, isDeleted: false } }),
      this.clicks.count({ where: { webinarId } }),
    ]);

    const activeChatters = await this.messages
      .createQueryBuilder('m')
      .select('COUNT(DISTINCT m.user_id)', 'c')
      .where('m.webinar_id = :webinarId AND m.is_deleted = false AND m.is_moderator = false', { webinarId })
      .getRawOne<{ c: string }>();

    return {
      uniqueViewers,
      peak: webinar.peakViewers,
      peakAt: webinar.peakAt,
      avgDurationSeconds: avgDuration,
      totalSessions: sessions.length,
      chatMessages,
      activeChatters: Number(activeChatters?.c ?? 0),
      ctaClicks,
      leads: ctaClicks,
      conversionPercent: uniqueViewers ? Math.round((ctaClicks / uniqueViewers) * 1000) / 10 : 0,
      retention: this.buildRetention(webinar, sessions),
    };
  }

  /** Chiqib ketish grafigi — vebinar davomida har bucketda faol sessiyalar (TZ 3.8.1). */
  private buildRetention(webinar: Webinar, sessions: WebinarSession[]) {
    const start = webinar.startedAt?.getTime();
    const end = (webinar.endedAt ?? new Date()).getTime();
    if (!start || end <= start) return [];
    const buckets = 20;
    const step = (end - start) / buckets;
    return Array.from({ length: buckets }).map((_, i) => {
      const bStart = start + i * step;
      const bEnd = bStart + step;
      const active = sessions.filter((s) => {
        const j = s.joinedAt.getTime();
        const l = (s.leftAt ?? new Date()).getTime();
        return j <= bEnd && l >= bStart;
      }).length;
      return { t: Math.round((i / buckets) * 100), active };
    });
  }

  // ---- Tomoshabinlar logi (TZ 3.8.2) ----
  async viewerLog(webinarId: string): Promise<ViewerLogRow[]> {
    const sessions = await this.sessions.find({ where: { webinarId } });
    if (!sessions.length) return [];

    const userIds = [...new Set(sessions.map((s) => s.userId))];
    const [users, msgCounts, clickUsers] = await Promise.all([
      this.users.find({ where: { id: In(userIds) } }),
      this.messages
        .createQueryBuilder('m')
        .select('m.user_id', 'userId')
        .addSelect('COUNT(*)', 'c')
        .where('m.webinar_id = :webinarId AND m.is_deleted = false', { webinarId })
        .groupBy('m.user_id')
        .getRawMany<{ userId: string; c: string }>(),
      this.clicks.find({ where: { webinarId }, select: ['userId'] }),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const msgMap = new Map(msgCounts.map((r) => [r.userId, Number(r.c)]));
    const clickedSet = new Set(clickUsers.map((c) => c.userId));
    const now = Date.now();

    return userIds.map((uid) => {
      const us = sessions.filter((s) => s.userId === uid);
      const user = userMap.get(uid);
      const totalSeconds = us.reduce(
        (sum, s) =>
          sum +
          (s.durationSeconds > 0
            ? s.durationSeconds
            : Math.max(0, Math.floor((now - s.joinedAt.getTime()) / 1000))),
        0,
      );
      const joinedAt = us.reduce<Date | null>((min, s) => (!min || s.joinedAt < min ? s.joinedAt : min), null);
      const leftAt = us.reduce<Date | null>((max, s) => (s.leftAt && (!max || s.leftAt > max) ? s.leftAt : max), null);
      return {
        userId: uid,
        name: user?.name ?? '—',
        phone: user?.phone ?? null,
        joinedAt,
        leftAt,
        totalSeconds,
        sessions: us.length,
        messages: msgMap.get(uid) ?? 0,
        ctaClicked: clickedSet.has(uid),
        device: user?.deviceType ?? 'unknown',
      };
    });
  }

  // ---- Leadlar hisoboti (TZ 3.8.3) ----
  async leads(webinarId: string): Promise<LeadRow[]> {
    const clicks = await this.clicks.find({
      where: { webinarId },
      order: { clickedAt: 'DESC' },
    });
    if (!clicks.length) return [];
    const ctaIds = [...new Set(clicks.map((c) => c.ctaId))];
    const ctas = await this.ctas.find({ where: { id: In(ctaIds) } });
    const titleMap = new Map(ctas.map((c) => [c.id, c.title]));

    return clicks.map((c) => ({
      id: c.id,
      name: c.userName,
      phone: c.userPhone,
      ctaTitle: titleMap.get(c.ctaId) ?? '—',
      clickedAt: c.clickedAt,
      secondsSinceJoin: c.secondsSinceJoin,
      slideIndex: c.slideIndexAtClick,
      formData: c.formData,
      status: c.leadStatus,
      note: c.leadNote,
    }));
  }

  // ---- Barcha vebinarlar bo'yicha lidlar (alohida "Lidlar" bo'limi) ----
  async allLeads(): Promise<AllLeadRow[]> {
    const clicks = await this.clicks.find({ order: { clickedAt: 'DESC' } });
    if (!clicks.length) return [];
    const ctaIds = [...new Set(clicks.map((c) => c.ctaId))];
    const webinarIds = [...new Set(clicks.map((c) => c.webinarId))];
    const [ctas, webinars] = await Promise.all([
      this.ctas.find({ where: { id: In(ctaIds) } }),
      this.webinars.find({ where: { id: In(webinarIds) } }),
    ]);
    const titleMap = new Map(ctas.map((c) => [c.id, c.title]));
    const webMap = new Map(webinars.map((w) => [w.id, w.title]));

    return clicks.map((c) => ({
      id: c.id,
      name: c.userName,
      phone: c.userPhone,
      ctaTitle: titleMap.get(c.ctaId) ?? '—',
      clickedAt: c.clickedAt,
      secondsSinceJoin: c.secondsSinceJoin,
      slideIndex: c.slideIndexAtClick,
      formData: c.formData,
      status: c.leadStatus,
      note: c.leadNote,
      webinarId: c.webinarId,
      webinarTitle: webMap.get(c.webinarId) ?? '—',
    }));
  }

  async updateLead(clickId: string, status?: LeadStatus, note?: string) {
    const click = await this.clicks.findOne({ where: { id: clickId } });
    if (!click) throw new NotFoundException('Lead topilmadi');
    if (status) click.leadStatus = status;
    if (note !== undefined) click.leadNote = note;
    return this.clicks.save(click);
  }
}
