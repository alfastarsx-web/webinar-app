import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { WebinarSession } from '../sessions/infrastructure/webinar-session.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { ChatMessage } from '../chat/infrastructure/chat-message.entity';
import { CtaClick } from '../cta/infrastructure/cta-click.entity';
import { CtaButton } from '../cta/infrastructure/cta-button.entity';
import { ReportsService } from './application/reports.service';
import { ReportsExportService } from './application/reports-export.service';
import { ReportsController } from './presentation/reports.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Webinar, WebinarSession, WebinarUser, ChatMessage, CtaClick, CtaButton]),
    AuthModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService, ReportsExportService],
})
export class ReportsModule {}
