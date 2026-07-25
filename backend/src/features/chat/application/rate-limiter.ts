import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../../realtime/redis.provider';
import { createHash } from 'crypto';

export interface RateResult {
  allowed: boolean;
  reason?: 'too_fast' | 'duplicate';
  retryAfterSeconds?: number;
}

/**
 * Chat spamidan himoya (TZ 2.4.4):
 *  - bitta foydalanuvchi belgilangan oynada 1 tadan ko'p xabar yubora olmaydi
 *    (standart 5s; slow rejimda 30/60s);
 *  - ketma-ket bir xil xabar bloklanadi.
 */
@Injectable()
export class RateLimiter {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async check(webinarId: string, userId: string, text: string, windowSeconds: number): Promise<RateResult> {
    const rateKey = `webinar:${webinarId}:rate:${userId}`;
    const dupKey = `webinar:${webinarId}:lastmsg:${userId}`;

    // Tezlik chegarasi: kalit mavjud bo'lsa — hali erta
    const ttl = await this.redis.ttl(rateKey);
    if (ttl > 0) {
      return { allowed: false, reason: 'too_fast', retryAfterSeconds: ttl };
    }

    // Takror xabar
    const hash = createHash('sha1').update(text).digest('hex');
    const last = await this.redis.get(dupKey);
    if (last === hash) {
      return { allowed: false, reason: 'duplicate' };
    }

    // O'tkazamiz va oynani o'rnatamiz
    const window = Math.max(1, windowSeconds);
    await this.redis.set(rateKey, '1', 'EX', window);
    await this.redis.set(dupKey, hash, 'EX', Math.max(window, 30));
    return { allowed: true };
  }
}
