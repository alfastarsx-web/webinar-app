import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { PresenceService } from './presence.service';
import { RealtimeBus } from './realtime-bus';

export interface ViewersUpdate {
  real: number;
  extra: number;
  total: number;
  names: string[];
}

/**
 * Ko'rinadigan tomoshabinlar bloki (TZ 2.5): real onlayn + moderator qo'shgan son,
 * hamda ko'rsatiladigan ismlar (10-15, aylanib turadi).
 */
@Injectable()
export class ViewersService {
  constructor(
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly presence: PresenceService,
    private readonly bus: RealtimeBus,
  ) {}

  async build(webinar: Webinar): Promise<ViewersUpdate> {
    const { real, names } = await this.presence.sampleNames(
      webinar.id,
      webinar.viewersNamesCount ?? 12,
    );
    const extra = Math.max(0, webinar.viewersExtra ?? 0);
    return { real, extra, total: real + extra, names };
  }

  /** viewers:update ni barcha ishtirokchilarga yuboradi (TZ 2.5.4 — WebSocket, polling emas). */
  async broadcast(webinarId: string): Promise<ViewersUpdate | null> {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) return null;
    const update = await this.build(webinar);
    this.bus.toWebinar(webinarId, 'viewers:update', update);
    return update;
  }

  /** Moderator "qo'shimcha son"ni o'zgartiradi — darhol barchada yangilanadi (TZ 3.7.1). */
  async setExtra(webinarId: string, extra: number): Promise<ViewersUpdate | null> {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    webinar.viewersExtra = Math.max(0, Math.floor(extra));
    await this.webinars.save(webinar);
    return this.broadcast(webinarId);
  }
}
