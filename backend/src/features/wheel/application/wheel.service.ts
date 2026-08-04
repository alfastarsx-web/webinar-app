import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WheelPrize } from '../infrastructure/wheel-prize.entity';
import { WheelSpin } from '../infrastructure/wheel-spin.entity';
import { WebinarUser } from '../../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../../webinars/infrastructure/webinar.entity';
import { PresenceService } from '../../realtime/presence.service';
import { RealtimeBus } from '../../realtime/realtime-bus';

// Omad kulib boqmasa tushadigan "yo'q" sektori (baraban doim tushishga joyga ega bo'lsin).
const CONSOLATION = { id: 'none', title: 'Omad kulib boqmadi 🍀', color: '#94a3b8' };

export interface PublicSegment {
  id: string;
  title: string;
  color: string;
}

export interface SpinResult {
  alreadySpun: boolean;
  won: boolean;
  prizeId: string | null;
  prizeTitle: string | null;
  prizeIndex: number; // viewer segmentlari ichidagi o'rin (animatsiya uchun)
  message: string;
}

const PALETTE = [
  '#7c6cff', '#f59e0b', '#10b981', '#ef4444', '#3b82f6',
  '#ec4899', '#14b8a6', '#f97316', '#8b5cf6', '#22c55e',
];

@Injectable()
export class WheelService {
  constructor(
    @InjectRepository(WheelPrize) private readonly prizes: Repository<WheelPrize>,
    @InjectRepository(WheelSpin) private readonly spins: Repository<WheelSpin>,
    @InjectRepository(WebinarUser) private readonly viewers: Repository<WebinarUser>,
    @InjectRepository(Webinar) private readonly webinars: Repository<Webinar>,
    private readonly presence: PresenceService,
    private readonly bus: RealtimeBus,
  ) {}

  // ---------- Admin ----------

  async adminState(webinarId: string) {
    const [webinar, prizes, spins] = await Promise.all([
      this.webinars.findOne({ where: { id: webinarId } }),
      this.prizes.find({ where: { webinarId }, order: { sortOrder: 'ASC', createdAt: 'ASC' } }),
      this.spins.find({ where: { webinarId }, order: { spunAt: 'DESC' } }),
    ]);
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    return {
      enabled: webinar.wheelEnabled,
      opensAt: webinar.wheelOpensAt,
      prizes,
      winners: spins.filter((s) => s.won).length,
      spins: spins.length,
    };
  }

  async createPrize(webinarId: string, data: Partial<WheelPrize>) {
    const count = await this.prizes.count({ where: { webinarId } });
    const prize = this.prizes.create({
      webinarId,
      title: data.title ?? 'Sovrin',
      minViewers: data.minViewers ?? 0,
      weight: data.weight ?? 1,
      color: data.color ?? PALETTE[count % PALETTE.length],
      quantityLimit: data.quantityLimit ?? null,
      isActive: data.isActive ?? true,
      sortOrder: data.sortOrder ?? count,
    });
    const saved = await this.prizes.save(prize);
    await this.broadcast(webinarId);
    return saved;
  }

  async updatePrize(prizeId: string, data: Partial<WheelPrize>) {
    const prize = await this.prizes.findOne({ where: { id: prizeId } });
    if (!prize) throw new NotFoundException('Sovrin topilmadi');
    Object.assign(prize, data);
    const saved = await this.prizes.save(prize);
    await this.broadcast(prize.webinarId);
    return saved;
  }

  async removePrize(prizeId: string) {
    const prize = await this.prizes.findOne({ where: { id: prizeId } });
    if (!prize) throw new NotFoundException('Sovrin topilmadi');
    const webinarId = prize.webinarId;
    await this.prizes.remove(prize);
    await this.broadcast(webinarId);
    return { ok: true };
  }

  async setConfig(webinarId: string, data: { enabled?: boolean; opensAt?: string | null }) {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    if (data.enabled !== undefined) webinar.wheelEnabled = data.enabled;
    if (data.opensAt !== undefined) {
      webinar.wheelOpensAt = data.opensAt ? new Date(data.opensAt) : null;
    }
    await this.webinars.save(webinar);
    await this.broadcast(webinarId);
    return { enabled: webinar.wheelEnabled, opensAt: webinar.wheelOpensAt };
  }

  /** Admin uchun g'oliblar ro'yxati (telefon bilan). */
  async winners(webinarId: string) {
    const rows = await this.spins.find({
      where: { webinarId },
      order: { spunAt: 'DESC' },
    });
    return rows.map((s) => ({
      id: s.id,
      name: s.userName,
      phone: s.userPhone,
      prizeTitle: s.prizeTitle,
      won: s.won,
      viewersAtSpin: s.viewersAtSpin,
      spunAt: s.spunAt,
    }));
  }

  // ---------- Viewer ----------

  /** Viewer ko'radigan baraban (maxfiy shartlarsiz — faqat nom + rang). */
  async publicWheel(webinarId: string, viewerId: string) {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    const segments = await this.buildSegments(webinarId);
    const existing = await this.spins.findOne({ where: { webinarId, userId: viewerId } });
    return {
      enabled: webinar.wheelEnabled,
      opensAt: webinar.wheelOpensAt,
      segments,
      alreadySpun: !!existing,
      result: existing
        ? {
            won: existing.won,
            prizeTitle: existing.prizeTitle,
            prizeIndex: this.indexInSegments(segments, existing.prizeId),
          }
        : null,
    };
  }

  /** Server-avtoritar aylantirish. Natijani SERVER hal qiladi (maxfiy siyosat). */
  async spin(webinarId: string, viewer: { id: string; name: string }): Promise<SpinResult> {
    const webinar = await this.webinars.findOne({ where: { id: webinarId } });
    if (!webinar) throw new NotFoundException('Vebinar topilmadi');
    if (!webinar.wheelEnabled) throw new BadRequestException('Baraban hozircha yopiq');
    if (webinar.wheelOpensAt && Date.now() < new Date(webinar.wheelOpensAt).getTime()) {
      throw new BadRequestException('Baraban hali ochilmagan');
    }

    const segments = await this.buildSegments(webinarId);

    // Bir foydalanuvchi — bir marta.
    const existing = await this.spins.findOne({ where: { webinarId, userId: viewer.id } });
    if (existing) {
      return {
        alreadySpun: true,
        won: existing.won,
        prizeId: existing.prizeId,
        prizeTitle: existing.prizeTitle,
        prizeIndex: this.indexInSegments(segments, existing.prizeId),
        message: existing.won
          ? `Siz allaqachon yutgansiz: ${existing.prizeTitle}`
          : 'Siz allaqachon aylantirgansiz',
      };
    }

    const prizes = await this.prizes.find({
      where: { webinarId, isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });

    // Ko'rinadigan o'quvchilar soni = real online + qo'shimcha (admin ko'rsatgan).
    const online = await this.presence.count(webinarId);
    const displayed = online + (webinar.viewersExtra ?? 0);

    // Maxfiy siyosat: faqat shartga yetgan va limiti tugamagan sovrinlar tushishi mumkin.
    const eligible = prizes.filter(
      (p) =>
        p.minViewers <= displayed &&
        (p.quantityLimit == null || p.wonCount < p.quantityLimit),
    );

    const chosen = this.pickWeighted(eligible);

    const userRow = await this.viewers.findOne({ where: { id: viewer.id } });
    const spin = await this.spins.save(
      this.spins.create({
        webinarId,
        userId: viewer.id,
        userName: userRow?.name ?? viewer.name,
        userPhone: userRow?.phone ?? null,
        prizeId: chosen?.id ?? null,
        prizeTitle: chosen?.title ?? null,
        won: !!chosen,
        viewersAtSpin: displayed,
      }),
    );

    if (chosen) {
      chosen.wonCount += 1;
      await this.prizes.save(chosen);
    }

    // Adminlarga jonli g'olib xabari (Lidlar/panel yangilanishi uchun).
    this.bus.toAdmins(webinarId, 'wheel:winner', {
      id: spin.id,
      name: spin.userName,
      prizeTitle: spin.prizeTitle,
      won: spin.won,
    });

    return {
      alreadySpun: false,
      won: !!chosen,
      prizeId: chosen?.id ?? null,
      prizeTitle: chosen?.title ?? null,
      prizeIndex: chosen
        ? prizes.findIndex((p) => p.id === chosen.id)
        : prizes.length, // consolation sektori (oxirgi)
      message: chosen
        ? `Tabriklaymiz! Siz yutdingiz: ${chosen.title}`
        : 'Bu safar omad kulib boqmadi',
    };
  }

  // ---------- Ichki yordamchilar ----------

  private async buildSegments(webinarId: string): Promise<PublicSegment[]> {
    const prizes = await this.prizes.find({
      where: { webinarId, isActive: true },
      order: { sortOrder: 'ASC', createdAt: 'ASC' },
    });
    const segs: PublicSegment[] = prizes.map((p, i) => ({
      id: p.id,
      title: p.title,
      color: p.color ?? PALETTE[i % PALETTE.length],
    }));
    segs.push({ ...CONSOLATION });
    return segs;
  }

  private indexInSegments(segments: PublicSegment[], prizeId: string | null): number {
    if (!prizeId) return segments.length - 1; // consolation (oxirgi)
    const i = segments.findIndex((s) => s.id === prizeId);
    return i >= 0 ? i : segments.length - 1;
  }

  private pickWeighted(prizes: WheelPrize[]): WheelPrize | null {
    if (!prizes.length) return null;
    const total = prizes.reduce((s, p) => s + Math.max(1, p.weight), 0);
    let r = Math.random() * total;
    for (const p of prizes) {
      r -= Math.max(1, p.weight);
      if (r <= 0) return p;
    }
    return prizes[prizes.length - 1];
  }

  private async broadcast(webinarId: string): Promise<void> {
    const [webinar, segments] = await Promise.all([
      this.webinars.findOne({ where: { id: webinarId } }),
      this.buildSegments(webinarId),
    ]);
    if (!webinar) return;
    this.bus.toWebinar(webinarId, 'wheel:update', {
      enabled: webinar.wheelEnabled,
      opensAt: webinar.wheelOpensAt,
      segments,
    });
  }
}
