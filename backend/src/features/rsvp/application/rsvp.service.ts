import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebinarRsvp } from '../infrastructure/webinar-rsvp.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { RealtimeBus } from '../../realtime/realtime-bus';

@Injectable()
export class RsvpService {
  constructor(
    @InjectRepository(WebinarRsvp) private readonly rsvps: Repository<WebinarRsvp>,
    @InjectRepository(WebinarUser) private readonly users: Repository<WebinarUser>,
    private readonly bus: RealtimeBus,
  ) {}

  /** Viewer'ning o'z javobi (bor bo'lsa). */
  async mine(webinarId: string, userId: string) {
    const row = await this.rsvps.findOne({ where: { webinarId, userId } });
    return { answered: !!row, attending: row ? row.attending : null };
  }

  /** Javobni saqlash/yangilash. */
  async set(webinarId: string, viewer: { id: string; name: string }, attending: boolean) {
    const userRow = await this.users.findOne({ where: { id: viewer.id } });
    let row = await this.rsvps.findOne({ where: { webinarId, userId: viewer.id } });
    if (!row) {
      row = this.rsvps.create({ webinarId, userId: viewer.id });
    }
    row.attending = attending;
    row.name = userRow?.name ?? viewer.name;
    row.phone = userRow?.phone ?? null;
    const saved = await this.rsvps.save(row);

    // Adminlarga jonli yangilash (qatnashmoqchilar ro'yxati uchun).
    this.bus.toAdmins(webinarId, 'rsvp:update', {
      userId: viewer.id,
      name: saved.name,
      attending: saved.attending,
    });
    return { answered: true, attending: saved.attending };
  }

  /** Admin: qatnashmoqchilar ro'yxati (attending=true) + hisob. */
  async adminList(webinarId: string) {
    const rows = await this.rsvps.find({
      where: { webinarId },
      order: { updatedAt: 'DESC' },
    });
    const attending = rows.filter((r) => r.attending);
    return {
      yes: attending.length,
      no: rows.filter((r) => !r.attending).length,
      attendees: attending.map((r) => ({
        userId: r.userId,
        name: r.name,
        phone: r.phone,
        at: r.updatedAt,
      })),
    };
  }
}
