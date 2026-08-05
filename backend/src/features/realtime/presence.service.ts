import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.provider';

const TTL_SECONDS = 45; // heartbeat 20s, TTL 45s (TZ 4.7)

/**
 * Real onlayn tomoshabinlar sonini Redis orqali aniq hisoblaydi (TZ 4.7).
 * Kalit: webinar:{id}:online:{userId} = foydalanuvchi ismi, TTL bilan.
 */
@Injectable()
export class PresenceService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  private key(webinarId: string, userId: string): string {
    return `webinar:${webinarId}:online:${userId}`;
  }

  private joinedKey(webinarId: string, userId: string): string {
    return `webinar:${webinarId}:joined:${userId}`;
  }

  private pattern(webinarId: string): string {
    return `webinar:${webinarId}:online:*`;
  }

  /** heartbeat — foydalanuvchi hali onlayn. TTL yangilanadi. Yangi ulanish bo'lsa true qaytadi. */
  async heartbeat(webinarId: string, userId: string, name: string): Promise<{ isNew: boolean }> {
    const existed = await this.redis.exists(this.key(webinarId, userId));
    await this.redis.set(this.key(webinarId, userId), name, 'EX', TTL_SECONDS);
    if (existed === 0) {
      // Birinchi ulanishda qo'shilgan vaqtni yozamiz (CTA secondsSinceJoin uchun, TZ 2.6.5)
      await this.redis.set(this.joinedKey(webinarId, userId), Date.now().toString(), 'EX', 43_200);
    }
    return { isNew: existed === 0 };
  }

  /** Foydalanuvchi vebinarga ulangandan beri o'tgan soniyalar (TZ 2.6.5). */
  async secondsSinceJoin(webinarId: string, userId: string): Promise<number | null> {
    const raw = await this.redis.get(this.joinedKey(webinarId, userId));
    if (!raw) return null;
    const ms = Date.now() - parseInt(raw, 10);
    return ms >= 0 ? Math.floor(ms / 1000) : null;
  }

  async leave(webinarId: string, userId: string): Promise<void> {
    await this.redis.del(this.key(webinarId, userId));
  }

  private async scanKeys(webinarId: string): Promise<string[]> {
    let cursor = '0';
    const keys: string[] = [];
    const match = this.pattern(webinarId);
    do {
      const [next, batch] = await this.redis.scan(cursor, 'MATCH', match, 'COUNT', 500);
      cursor = next;
      keys.push(...batch);
    } while (cursor !== '0');
    return keys;
  }

  /** Real onlayn son (SCAN — KEYS emas, katta miqyos uchun xavfsiz). */
  async count(webinarId: string): Promise<number> {
    const keys = await this.scanKeys(webinarId);
    return keys.length;
  }

  /** Ayni damda onlayn foydalanuvchilarning userId'lari to'plami. */
  async onlineUserIds(webinarId: string): Promise<Set<string>> {
    const keys = await this.scanKeys(webinarId);
    const prefix = `webinar:${webinarId}:online:`;
    return new Set(keys.map((k) => k.slice(prefix.length)));
  }

  /**
   * Ko'rsatish uchun onlayn foydalanuvchilardan tasodifiy N ta ismni qaytaradi (TZ 2.5.3).
   * Ismlar har chaqiruvda aralashtiriladi — jonli "aylanish" taassuroti uchun.
   */
  async sampleNames(webinarId: string, limit: number): Promise<{ real: number; names: string[] }> {
    const keys = await this.scanKeys(webinarId);
    const real = keys.length;
    if (real === 0) return { real: 0, names: [] };

    const sampled = shuffle(keys).slice(0, Math.max(0, limit));
    const names = sampled.length ? await this.redis.mget(...sampled) : [];
    return { real, names: names.filter((n): n is string => !!n) };
  }
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
