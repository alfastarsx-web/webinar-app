import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CtaButton } from '../infrastructure/cta-button.entity';
import { CtaClick } from '../infrastructure/cta-click.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { CtaType } from '../../../common/enums';
import { PresenceService } from '../../realtime/presence.service';
import { RealtimeBus } from '../../realtime/realtime-bus';
import { WebhookService } from '../../integrations/application/webhook.service';

export interface ClickResponse {
  ok: boolean;
  type: CtaType;
  alreadyClicked?: boolean;
  targetUrl?: string | null;
  deeplinkPath?: string | null;
  message?: string;
}

@Injectable()
export class CtaService {
  constructor(
    @InjectRepository(CtaButton) private readonly buttons: Repository<CtaButton>,
    @InjectRepository(CtaClick) private readonly clicks: Repository<CtaClick>,
    @InjectRepository(WebinarUser) private readonly viewers: Repository<WebinarUser>,
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly presence: PresenceService,
    private readonly bus: RealtimeBus,
    private readonly webhook: WebhookService,
  ) {}

  /** Viewer uchun faol CTA'lar (ochiq maydonlar). */
  async listActive(webinarId: string) {
    const rows = await this.buttons.find({
      where: { webinarId, isActive: true },
      order: { sortOrder: 'ASC' },
    });
    return rows.map((c) => this.toPublic(c));
  }

  async adminList(webinarId: string) {
    return this.buttons.find({ where: { webinarId }, order: { sortOrder: 'ASC' } });
  }

  async create(webinarId: string, data: Partial<CtaButton>) {
    const cta = this.buttons.create({ ...data, webinarId });
    const saved = await this.buttons.save(cta);
    await this.broadcastActive(webinarId);
    return saved;
  }

  async update(id: string, data: Partial<CtaButton>) {
    const cta = await this.buttons.findOne({ where: { id } });
    if (!cta) throw new NotFoundException('CTA topilmadi');
    Object.assign(cta, data);
    const saved = await this.buttons.save(cta);
    await this.broadcastActive(cta.webinarId);
    return saved;
  }

  async setActive(id: string, isActive: boolean) {
    const cta = await this.buttons.findOne({ where: { id } });
    if (!cta) throw new NotFoundException('CTA topilmadi');
    cta.isActive = isActive;
    await this.buttons.save(cta);
    await this.broadcastActive(cta.webinarId);
    return cta;
  }

  async remove(id: string) {
    const cta = await this.buttons.findOne({ where: { id } });
    if (!cta) throw new NotFoundException('CTA topilmadi');
    const webinarId = cta.webinarId;
    await this.buttons.remove(cta);
    await this.broadcastActive(webinarId);
    return { ok: true };
  }

  /** Faol CTA'lar ro'yxatini barchaga yuboradi (TZ 4.3 cta:update). */
  async broadcastActive(webinarId: string): Promise<void> {
    const active = await this.listActive(webinarId);
    this.bus.toWebinar(webinarId, 'cta:update', { activeCtas: active });
  }

  /**
   * CTA bosilishi = lead (TZ 2.6.5). Ism/telefon o'sha paytdagi holat sifatida saqlanadi.
   */
  async recordClick(
    webinarId: string,
    ctaId: string,
    viewer: { id: string; name: string },
    formData?: unknown,
  ): Promise<ClickResponse> {
    const cta = await this.buttons.findOne({ where: { id: ctaId, webinarId } });
    if (!cta) throw new NotFoundException('CTA topilmadi');

    // Lead turi uchun qayta bosishni bloklash (TZ 2.6.4)
    if (cta.type === CtaType.Lead || cta.type === CtaType.Form) {
      const existing = await this.clicks.findOne({
        where: { webinarId, ctaId, userId: viewer.id },
      });
      if (existing) {
        return { ok: true, type: cta.type, alreadyClicked: true, message: 'Arizangiz allaqachon qabul qilingan' };
      }
    }

    const [webinar, userRow, secondsSinceJoin] = await Promise.all([
      this.webinars.findOne({ where: { id: webinarId } }),
      this.viewers.findOne({ where: { id: viewer.id } }),
      this.presence.secondsSinceJoin(webinarId, viewer.id),
    ]);

    const saved = await this.clicks.save(
      this.clicks.create({
        webinarId,
        ctaId,
        userId: viewer.id,
        userName: userRow?.name ?? viewer.name,
        userPhone: userRow?.phone ?? null, // faqat backendda/adminlarda ko'rinadi
        formData: formData ?? null,
        slideIndexAtClick: webinar?.currentSlideIndex ?? null,
        secondsSinceJoin: secondsSinceJoin ?? null,
      }),
    );

    // Tashqi CRM'ga lead webhook (TZ 3.8.5) — bloklamaydi
    void this.webhook.fireLead({
      leadId: saved.id,
      webinarId,
      ctaId,
      ctaTitle: cta.title,
      ctaType: cta.type,
      name: saved.userName,
      phone: saved.userPhone,
      formData: saved.formData,
      slideIndex: saved.slideIndexAtClick,
      secondsSinceJoin: saved.secondsSinceJoin,
      clickedAt: saved.clickedAt,
    });

    switch (cta.type) {
      case CtaType.Link:
        return { ok: true, type: cta.type, targetUrl: cta.targetUrl };
      case CtaType.Deeplink:
        return { ok: true, type: cta.type, deeplinkPath: cta.deeplinkPath };
      case CtaType.Form:
        return { ok: true, type: cta.type, message: 'Ma’lumotlaringiz qabul qilindi' };
      case CtaType.Lead:
      default:
        return { ok: true, type: cta.type, message: 'Arizangiz qabul qilindi, tez orada bog’lanamiz' };
    }
  }

  private toPublic(c: CtaButton) {
    return {
      id: c.id,
      title: c.title,
      type: c.type,
      style: c.style,
      position: c.position,
      // Havola/deeplink faqat bosilgandan keyin javobda beriladi (bu yerda oshkor qilinmaydi)
      formSchema: c.type === CtaType.Form ? c.formSchema : null,
    };
  }
}
