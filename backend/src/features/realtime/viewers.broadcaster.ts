import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { ChatMessage } from '../chat/infrastructure/chat-message.entity';
import { CtaClick } from '../cta/infrastructure/cta-click.entity';
import { WebinarStatus } from '../../common/enums';
import { PresenceService } from './presence.service';
import { ViewersService } from './viewers.service';
import { RealtimeBus } from './realtime-bus';

/**
 * Jonli vebinarlar uchun davriy real-time yangilanishlar (TZ 5.1: hisoblagich < 2s):
 *  - viewers:update — barchaga (real+extra+total+ismlar);
 *  - admin:stats — adminlarga (real, xabarlar, CTA bosishlar).
 */
@Injectable()
export class ViewersBroadcaster {
  private readonly logger = new Logger('ViewersBroadcaster');
  private running = false;

  constructor(
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    @InjectRepository(ChatMessage) private readonly messages: Repository<ChatMessage>,
    @InjectRepository(CtaClick) private readonly ctaClicks: Repository<CtaClick>,
    private readonly presence: PresenceService,
    private readonly viewers: ViewersService,
    private readonly bus: RealtimeBus,
  ) {}

  @Interval('viewers-tick', 3000)
  async tick(): Promise<void> {
    if (this.running) return; // sekin so'rovda ustma-ust ishlashni oldini olish
    this.running = true;
    try {
      // Live + Scheduled: kutish xonasidagi onlayn son ham ko'rinsin.
      const active = await this.webinars.find({
        where: { status: In([WebinarStatus.Live, WebinarStatus.Scheduled]) },
      });
      for (const webinar of active) {
        const update = await this.viewers.build(webinar);
        this.bus.toWebinar(webinar.id, 'viewers:update', update);

        // Peak (eng yuqori real onlayn) — faqat jonli efir uchun (TZ 3.8.1)
        if (webinar.status === WebinarStatus.Live && update.real > (webinar.peakViewers ?? 0)) {
          await this.webinars.update(webinar.id, {
            peakViewers: update.real,
            peakAt: new Date(),
          });
        }

        const [messages, ctaClicks] = await Promise.all([
          this.messages.count({ where: { webinarId: webinar.id, isDeleted: false } }),
          this.ctaClicks.count({ where: { webinarId: webinar.id } }),
        ]);
        this.bus.toAdmins(webinar.id, 'admin:stats', {
          real: update.real,
          extra: update.extra,
          total: update.total,
          messages,
          ctaClicks,
          leads: ctaClicks,
        });
      }
    } catch (e) {
      this.logger.debug(`tick xatosi: ${(e as Error).message}`);
    } finally {
      this.running = false;
    }
  }
}
