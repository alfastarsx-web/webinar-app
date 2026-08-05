import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './features/realtime/redis.module';
import { RealtimeBusModule } from './features/realtime/realtime-bus.module';
import { PresenceModule } from './features/realtime/presence.module';
import { SessionsModule } from './features/sessions/sessions.module';
import { IntegrationsModule } from './features/integrations/integrations.module';
import { AuditModule } from './features/audit/audit.module';
import { AuthModule } from './features/auth/auth.module';
import { WebinarModule } from './features/webinars/webinar.module';
import { ChatModule } from './features/chat/chat.module';
import { CtaModule } from './features/cta/cta.module';
import { WheelModule } from './features/wheel/wheel.module';
import { ParticipantsModule } from './features/participants/participants.module';
import { RsvpModule } from './features/rsvp/rsvp.module';
import { SlidesModule } from './features/slides/slides.module';
import { RealtimeModule } from './features/realtime/realtime.module';
import { ReportsModule } from './features/reports/reports.module';
import { AdminUsersModule } from './features/admin-users/admin-users.module';
import { SeedModule } from './features/seed/seed.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    DatabaseModule,
    // Global infratuzilma modullari
    RedisModule,
    RealtimeBusModule,
    PresenceModule,
    SessionsModule,
    IntegrationsModule,
    AuditModule,
    // Feature modullari
    AuthModule,
    WebinarModule,
    ChatModule,
    CtaModule,
    WheelModule,
    ParticipantsModule,
    RsvpModule,
    SlidesModule,
    RealtimeModule,
    ReportsModule,
    AdminUsersModule,
    SeedModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
