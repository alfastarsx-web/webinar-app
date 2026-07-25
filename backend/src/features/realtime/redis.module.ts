import { Global, Module } from '@nestjs/common';
import { RedisProvider } from './redis.provider';

/** Global — REDIS_CLIENT'ni har qanday feature moduli inject qila oladi. */
@Global()
@Module({
  providers: [RedisProvider],
  exports: [RedisProvider],
})
export class RedisModule {}
