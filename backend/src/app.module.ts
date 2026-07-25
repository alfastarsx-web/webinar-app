import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './features/auth/auth.module';
import { WebinarModule } from './features/webinars/webinar.module';
import { RealtimeModule } from './features/realtime/realtime.module';
import { SeedModule } from './features/seed/seed.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    DatabaseModule,
    AuthModule,
    WebinarModule,
    RealtimeModule,
    SeedModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
