import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ChatService } from '../application/chat.service';
import { HistoryQueryDto } from './dto/chat.dto';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';

@UseGuards(ViewerAuthGuard)
@Controller('webinars/:id/messages')
export class ViewerChatController {
  constructor(private readonly chat: ChatService) {}

  /** TZ: GET /api/v1/webinars/{id}/messages — chat tarixi (paginatsiya). */
  @Get()
  history(@Param('id') id: string, @Query() query: HistoryQueryDto) {
    return this.chat.history(id, query.beforeId, query.limit ?? 50);
  }
}
