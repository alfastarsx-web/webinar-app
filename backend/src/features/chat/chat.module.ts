import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ChatMessage } from './infrastructure/chat-message.entity';
import { ChatBlock } from './infrastructure/chat-block.entity';
import { BannedWord } from '../moderation/infrastructure/banned-word.entity';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { ChatService } from './application/chat.service';
import { ModerationService } from './application/moderation.service';
import { RateLimiter } from './application/rate-limiter';
import { ViewerChatController } from './presentation/viewer-chat.controller';
import { AdminChatController } from './presentation/admin-chat.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ChatMessage, ChatBlock, BannedWord, Webinar]),
    AuthModule,
  ],
  controllers: [ViewerChatController, AdminChatController],
  providers: [ChatService, ModerationService, RateLimiter],
  exports: [ChatService, ModerationService],
})
export class ChatModule {}
