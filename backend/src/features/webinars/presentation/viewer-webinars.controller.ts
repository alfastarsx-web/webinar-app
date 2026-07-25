import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { WebinarsService } from '../application/webinars.service';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';

@UseGuards(ViewerAuthGuard)
@Controller('webinars')
export class ViewerWebinarsController {
  constructor(private readonly webinars: WebinarsService) {}

  /** TZ: GET /api/v1/webinars/{id} — vebinar holati va sozlamalari (ochiq maydonlar). */
  @Get(':id')
  async get(@Param('id') id: string) {
    const webinar = await this.webinars.getOrFail(id);
    return this.webinars.toPublicState(webinar);
  }
}
