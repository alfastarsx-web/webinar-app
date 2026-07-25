import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.provider';

const TTL_SECONDS = 45; // heartbeat 20s, TTL 45s (TZ 4.7)

/**
 * Real onlayn tomoshabinlar sonini Redis orqali aniq hisoblaydi (TZ 4.7).
 * webinar:{id}:online — har bir userId uchun TTL bilan kalit.
 */
@Injectable()
export class PresenceService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  private key(webinarId: string, userId: string): string {
    return `webinar:${webinarId}:online:${userId}`;
  }

  private pattern(webinarId: string): string {
    return `webinar:${webinarId}:online:*`;
  }

  /** heartbeat — foydalanuvchi hali onlayn. TTL yangilanadi. */
  async heartbeat(webinarId: string, userId: string): Promise<void> {
    await this.redis.set(this.key(webinarId, userId), '1', 'EX', TTL_SECONDS);
  }

  async leave(webinarId: string, userId: string): Promise<void> {
    await this.redis.del(this.key(webinarId, userId));
  }

  /** Real onlayn son. Katta miqyosda SCAN ishlatiladi (KEYS emas). */
  async count(webinarId: string): Promise<number> {
    let cursor = '0';
    let total = 0;
    const match = this.pattern(webinarId);
    do {
      const [next, keys] = await this.redis.scan(cursor, 'MATCH', match, 'COUNT', 500);
      cursor = next;
      total += keys.length;
    } while (cursor !== '0');
    return total;
  }

  /**
   * Ko'rinadigan son = real onlayn + moderator qo'shgan son (TZ 2.5.2).
   */
  async visibleTotal(webinarId: string, extra: number): Promise<{ real: number; extra: number; total: number }> {
    const real = await this.count(webinarId);
    return { real, extra, total: real + Math.max(0, extra) };
  }
}
