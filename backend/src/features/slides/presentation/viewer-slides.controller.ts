import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { SlidesService } from '../application/slides.service';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';

@UseGuards(ViewerAuthGuard)
@Controller('webinars/:id/slides')
export class ViewerSlidesController {
  constructor(private readonly slides: SlidesService) {}

  /** TZ: GET /api/v1/webinars/{id}/slides — faol deck sahifalari (oldindan yuklash). */
  @Get()
  getSlides(@Param('id') id: string) {
    return this.slides.viewerSlides(id);
  }
}
