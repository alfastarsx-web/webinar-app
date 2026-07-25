import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RedisProvider } from './redis.provider';
import { PresenceService } from './presence.service';
import { WebinarGateway } from './webinar.gateway';

@Module({
  imports: [AuthModule],
  providers: [RedisProvider, PresenceService, WebinarGateway],
  exports: [PresenceService, WebinarGateway, RedisProvider],
})
export class RealtimeModule {}
