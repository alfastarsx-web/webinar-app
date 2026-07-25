import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { ChatMessage } from '../chat/infrastructure/chat-message.entity';
import { CtaClick } from '../cta/infrastructure/cta-click.entity';
import { AuthModule } from '../auth/auth.module';
import { ChatModule } from '../chat/chat.module';
import { CtaModule } from '../cta/cta.module';
import { WebinarModule } from '../webinars/webinar.module';
import { SlidesModule } from '../slides/slides.module';
import { ViewersService } from './viewers.service';
import { ViewersBroadcaster } from './viewers.broadcaster';
import { WebinarGateway } from './webinar.gateway';

/**
 * Real-time yadro: WebSocket gateway, tomoshabinlar hisoblagichi va davriy broadcaster.
 * REDIS_CLIENT, RealtimeBus va PresenceService global modullardan keladi.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([Webinar, ChatMessage, CtaClick]),
    AuthModule,
    ChatModule,
    CtaModule,
    WebinarModule,
    SlidesModule,
  ],
  providers: [WebinarGateway, ViewersService, ViewersBroadcaster],
  exports: [ViewersService],
})
export class RealtimeModule {}
