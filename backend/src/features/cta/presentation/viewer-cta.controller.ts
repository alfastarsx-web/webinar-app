import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CtaService } from '../application/cta.service';
import { ClickCtaDto } from './dto/cta.dto';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';
import { AuthedViewer, CurrentViewer } from '../../auth/presentation/current-user.decorator';

@UseGuards(ViewerAuthGuard)
@Controller('webinars/:id/cta')
export class ViewerCtaController {
  constructor(private readonly cta: CtaService) {}

  @Get()
  active(@Param('id') id: string) {
    return this.cta.listActive(id);
  }

  /** TZ: POST /api/v1/webinars/{id}/cta/{ctaId}/click */
  @Post(':ctaId/click')
  click(
    @Param('id') id: string,
    @Param('ctaId') ctaId: string,
    @Body() dto: ClickCtaDto,
    @CurrentViewer() viewer: AuthedViewer,
  ) {
    return this.cta.recordClick(id, ctaId, { id: viewer.sub, name: viewer.name }, dto.formData);
  }
}
