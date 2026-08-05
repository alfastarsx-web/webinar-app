import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ParticipantsService } from '../application/participants.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id/participants')
export class AdminParticipantsController {
  constructor(private readonly participants: ParticipantsService) {}

  @Get()
  list(@Param('id') id: string) {
    return this.participants.list(id);
  }
}
