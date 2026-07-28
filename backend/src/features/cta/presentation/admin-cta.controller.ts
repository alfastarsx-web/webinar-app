import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CtaService } from '../application/cta.service';
import { CreateCtaDto, ToggleCtaDto, UpdateCtaDto } from './dto/cta.dto';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id/cta')
export class AdminCtaController {
  constructor(private readonly cta: CtaService) {}

  @Get()
  list(@Param('id') id: string) {
    return this.cta.adminList(id);
  }

  @Post()
  create(@Param('id') id: string, @Body() dto: CreateCtaDto) {
    return this.cta.create(id, dto);
  }

  @Patch(':ctaId')
  update(@Param('ctaId') ctaId: string, @Body() dto: UpdateCtaDto) {
    return this.cta.update(ctaId, dto);
  }

  @Patch(':ctaId/active')
  toggle(@Param('ctaId') ctaId: string, @Body() dto: ToggleCtaDto) {
    return this.cta.setActive(ctaId, dto.isActive);
  }

  @Delete(':ctaId')
  remove(@Param('ctaId') ctaId: string) {
    return this.cta.remove(ctaId);
  }
}
