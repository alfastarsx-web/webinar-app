import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WebinarSession } from '../infrastructure/webinar-session.entity';

/**
 * Kirib-chiqish sessiyalari (TZ 4.4, 3.8.2). Gateway viewer ulanganda ochadi,
 * uzilganda yopadi. Davomiylik joinedAt..leftAt bo'yicha hisoblanadi.
 */
@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(WebinarSession)
    private readonly sessions: Repository<WebinarSession>,
  ) {}

  async open(webinarId: string, userId: string, ip?: string, ua?: string): Promise<void> {
    // Ochiq sessiya bo'lsa qayta ishlatamiz (bir foydalanuvchi bir vaqtda 2 ulanish — TZ 4.6)
    const existing = await this.sessions.findOne({
      where: { webinarId, userId, isActive: true },
    });
    if (existing) return;

    await this.sessions.save(
      this.sessions.create({
        webinarId,
        userId,
        joinedAt: new Date(),
        isActive: true,
        ipAddress: ip ?? null,
        userAgent: ua ?? null,
      }),
    );
  }

  async close(webinarId: string, userId: string): Promise<void> {
    const active = await this.sessions.find({
      where: { webinarId, userId, isActive: true },
    });
    const now = new Date();
    for (const s of active) {
      s.leftAt = now;
      s.isActive = false;
      s.durationSeconds = Math.max(
        0,
        Math.floor((now.getTime() - s.joinedAt.getTime()) / 1000),
      );
    }
    if (active.length) await this.sessions.save(active);
  }
}
