import { Provider } from '@nestjs/common';
import Redis from 'ioredis';
import { env } from '../../config/env';

export const REDIS_CLIENT = 'REDIS_CLIENT';

export const RedisProvider: Provider = {
  provide: REDIS_CLIENT,
  useFactory: (): Redis => {
    const client = new Redis({
      host: env.redis.host,
      port: env.redis.port,
      lazyConnect: false,
      maxRetriesPerRequest: 2,
    });
    client.on('error', () => {
      /* ulanish xatoliklari log'ni to'ldirmasligi uchun yutiladi */
    });
    return client;
  },
};
