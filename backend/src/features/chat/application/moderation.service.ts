import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BannedWord } from '../../moderation/infrastructure/banned-word.entity';
import { ChatBlock } from '../infrastructure/chat-block.entity';
import { normalizeForCompare } from './text-sanitizer';
import { RealtimeBus } from '../../realtime/realtime-bus';

@Injectable()
export class ModerationService {
  private bannedCache: string[] = [];
  private cacheLoadedAt = 0;
  private readonly cacheTtlMs = 30_000;

  constructor(
    @InjectRepository(BannedWord) private readonly bannedWords: Repository<BannedWord>,
    @InjectRepository(ChatBlock) private readonly blocks: Repository<ChatBlock>,
    private readonly bus: RealtimeBus,
  ) {}

  // ---- Taqiqlangan so'zlar ----

  private async loadBanned(): Promise<string[]> {
    if (Date.now() - this.cacheLoadedAt < this.cacheTtlMs && this.cacheLoadedAt) {
      return this.bannedCache;
    }
    const rows = await this.bannedWords.find();
    this.bannedCache = rows.map((r) => normalizeForCompare(r.word)).filter(Boolean);
    this.cacheLoadedAt = Date.now();
    return this.bannedCache;
  }

  /** Xabar taqiqlangan so'z o'z ichiga olsa true (avtomatik yashiriladi, TZ 2.4.4). */
  async containsBannedWord(text: string): Promise<boolean> {
    const words = await this.loadBanned();
    if (!words.length) return false;
    const normalized = normalizeForCompare(text);
    return words.some((w) => normalized.includes(w));
  }

  async listBannedWords(): Promise<BannedWord[]> {
    return this.bannedWords.find({ order: { createdAt: 'DESC' } });
  }

  async addBannedWord(word: string): Promise<BannedWord> {
    const value = word.trim().toLowerCase();
    const existing = await this.bannedWords.findOne({ where: { word: value } });
    if (existing) return existing;
    this.invalidate();
    return this.bannedWords.save(this.bannedWords.create({ word: value }));
  }

  async removeBannedWord(id: string): Promise<void> {
    await this.bannedWords.delete(id);
    this.invalidate();
  }

  private invalidate(): void {
    this.cacheLoadedAt = 0;
  }

  // ---- Bloklar (TZ 2.4.7, 3.6.2) ----

  async isBlocked(webinarId: string, userId: string): Promise<boolean> {
    const block = await this.blocks.findOne({
      where: { webinarId, userId, isActive: true },
    });
    return !!block;
  }

  async block(webinarId: string, userId: string, blockedBy: string | null, reason?: string): Promise<ChatBlock> {
    const existing = await this.blocks.findOne({ where: { webinarId, userId, isActive: true } });
    if (existing) return existing;
    const block = await this.blocks.save(
      this.blocks.create({ webinarId, userId, blockedBy, reason: reason ?? null, isActive: true }),
    );
    // Faqat bloklangan foydalanuvchiga (TZ 4.3 user:blocked)
    this.bus.toUser(webinarId, userId, 'user:blocked', { reason: reason ?? null });
    return block;
  }

  async unblock(webinarId: string, userId: string): Promise<void> {
    await this.blocks.update(
      { webinarId, userId, isActive: true },
      { isActive: false, unblockedAt: new Date() },
    );
  }

  async listBlocks(webinarId: string): Promise<ChatBlock[]> {
    return this.blocks.find({ where: { webinarId, isActive: true }, order: { blockedAt: 'DESC' } });
  }
}
