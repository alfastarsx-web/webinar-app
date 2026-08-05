import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { WebinarSession } from '../../sessions/infrastructure/webinar-session.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { PresenceService } from '../../realtime/presence.service';

export interface ParticipantRow {
  userId: string;
  name: string;
  online: boolean;
  joinedAt: Date;
  lastSeenAt: Date;
  sessions: number;
}

@Injectable()
export class ParticipantsService {
  constructor(
    @InjectRepository(WebinarSession) private readonly sessions: Repository<WebinarSession>,
    @InjectRepository(WebinarUser) private readonly users: Repository<WebinarUser>,
    private readonly presence: PresenceService,
  ) {}

  /**
   * Vebinarga qo'shilgan foydalanuvchilar ro'yxati.
   * Onlayn bo'lganlar tepada (online desc), so'ng oxirgi faollik bo'yicha (yangi -> eski).
   */
  async list(webinarId: string): Promise<{ online: number; total: number; participants: ParticipantRow[] }> {
    const [rows, onlineSet] = await Promise.all([
      this.sessions.find({ where: { webinarId }, order: { joinedAt: 'ASC' } }),
      this.presence.onlineUserIds(webinarId),
    ]);

    // Foydalanuvchi bo'yicha sessiyalarni birlashtiramiz.
    const byUser = new Map<
      string,
      { joinedAt: Date; lastSeenAt: Date; sessions: number }
    >();
    for (const s of rows) {
      const last = s.leftAt ?? s.joinedAt;
      const cur = byUser.get(s.userId);
      if (!cur) {
        byUser.set(s.userId, { joinedAt: s.joinedAt, lastSeenAt: last, sessions: 1 });
      } else {
        if (s.joinedAt < cur.joinedAt) cur.joinedAt = s.joinedAt;
        if (last > cur.lastSeenAt) cur.lastSeenAt = last;
        cur.sessions += 1;
      }
    }

    const userIds = [...byUser.keys()];
    const nameMap = new Map<string, string>();
    if (userIds.length) {
      const users = await this.users.find({ where: { id: In(userIds) } });
      users.forEach((u) => nameMap.set(u.id, u.name));
    }

    const now = new Date();
    const participants: ParticipantRow[] = userIds.map((userId) => {
      const info = byUser.get(userId)!;
      const online = onlineSet.has(userId);
      return {
        userId,
        name: nameMap.get(userId) ?? 'Mehmon',
        online,
        joinedAt: info.joinedAt,
        // Onlayn bo'lsa "hozir" faol; aks holda oxirgi ko'rilgan vaqt.
        lastSeenAt: online ? now : info.lastSeenAt,
        sessions: info.sessions,
      };
    });

    participants.sort((a, b) => {
      if (a.online !== b.online) return a.online ? -1 : 1; // onlayn tepada
      return b.lastSeenAt.getTime() - a.lastSeenAt.getTime(); // yangi faollik yuqorida
    });

    return {
      online: participants.filter((p) => p.online).length,
      total: participants.length,
      participants,
    };
  }
}
