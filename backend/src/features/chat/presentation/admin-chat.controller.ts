import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ChatService } from '../application/chat.service';
import { ModerationService } from '../application/moderation.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { AuthedAdmin, CurrentAdmin } from '../../auth/presentation/current-user.decorator';
import {
  AnnouncementDto,
  BannedWordDto,
  BlockUserDto,
  ChatModeDto,
  HistoryQueryDto,
  ModeratorMessageDto,
} from './dto/chat.dto';

/**
 * Moderatsiya amallari REST orqali ham mavjud (WebSocket'ga qo'shimcha zaxira).
 * Amallar broadcast'ni ChatService/ModerationService ichida bajaradi.
 */
@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id/chat')
export class AdminChatController {
  constructor(
    private readonly chat: ChatService,
    private readonly moderation: ModerationService,
  ) {}

  @Get('messages')
  history(@Param('id') id: string, @Query() query: HistoryQueryDto) {
    return this.chat.history(id, query.beforeId, query.limit ?? 50);
  }

  @Post('messages')
  send(
    @Param('id') id: string,
    @Body() dto: ModeratorMessageDto,
    @CurrentAdmin() admin: AuthedAdmin,
  ) {
    return this.chat.sendModeratorMessage(
      id,
      { id: admin.sub, name: admin.email },
      dto.text,
      dto.replyToMessageId,
    );
  }

  @Post('announce')
  announce(@Param('id') id: string, @Body() dto: AnnouncementDto, @CurrentAdmin() admin: AuthedAdmin) {
    return this.chat.announce(id, { id: admin.sub, name: admin.email }, dto.text);
  }

  @Delete('messages/:messageId')
  async remove(
    @Param('id') id: string,
    @Param('messageId') messageId: string,
    @CurrentAdmin() admin: AuthedAdmin,
  ) {
    await this.chat.deleteMessage(id, messageId, admin.sub);
    return { ok: true };
  }

  @Post('messages/:messageId/pin')
  async pin(@Param('id') id: string, @Param('messageId') messageId: string) {
    await this.chat.pinMessage(id, messageId);
    return { ok: true };
  }

  @Delete('pin')
  async unpin(@Param('id') id: string) {
    await this.chat.unpin(id);
    return { ok: true };
  }

  @Post('mode')
  async setMode(@Param('id') id: string, @Body() dto: ChatModeDto) {
    await this.chat.setChatMode(id, dto.mode, dto.slowSeconds);
    return { ok: true };
  }

  // ---- Bloklar ----

  @Get('blocks')
  blocks(@Param('id') id: string) {
    return this.moderation.listBlocks(id);
  }

  @Post('blocks')
  async block(@Param('id') id: string, @Body() dto: BlockUserDto, @CurrentAdmin() admin: AuthedAdmin) {
    const block = await this.moderation.block(id, dto.userId, admin.sub, dto.reason);
    return { ok: true, block };
  }

  @Delete('blocks/:userId')
  async unblock(@Param('id') id: string, @Param('userId') userId: string) {
    await this.moderation.unblock(id, userId);
    return { ok: true };
  }

  // ---- Taqiqlangan so'zlar (TZ 3.6.5) ----

  @Get('banned-words')
  bannedWords() {
    return this.moderation.listBannedWords();
  }

  @Post('banned-words')
  addWord(@Body() dto: BannedWordDto) {
    return this.moderation.addBannedWord(dto.word);
  }

  @Delete('banned-words/:wordId')
  async removeWord(@Param('wordId') wordId: string) {
    await this.moderation.removeBannedWord(wordId);
    return { ok: true };
  }
}
