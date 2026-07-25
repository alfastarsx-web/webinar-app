import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { WebinarsService } from '../application/webinars.service';
import {
  CreateWebinarDto,
  ListWebinarsQueryDto,
  UpdateWebinarDto,
} from './dto/webinar.dto';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { Roles } from '../../auth/presentation/roles.decorator';
import { AdminRole } from '../../../common/enums';
import { AuthedAdmin, CurrentAdmin } from '../../auth/presentation/current-user.decorator';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/webinars')
export class AdminWebinarsController {
  constructor(private readonly webinars: WebinarsService) {}

  @Get()
  list(@Query() query: ListWebinarsQueryDto) {
    return this.webinars.list(query);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.webinars.getOrFail(id);
  }

  // Vebinar yaratish/o'chirish — faqat admin (TZ 3.1: moderator faqat efir boshqaruvi)
  @Roles(AdminRole.Admin)
  @Post()
  create(@Body() dto: CreateWebinarDto, @CurrentAdmin() admin: AuthedAdmin) {
    return this.webinars.create(dto, admin.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateWebinarDto) {
    return this.webinars.update(id, dto);
  }

  @Post(':id/start')
  start(@Param('id') id: string) {
    return this.webinars.start(id);
  }

  @Post(':id/end')
  end(@Param('id') id: string) {
    return this.webinars.end(id);
  }

  @Roles(AdminRole.Admin)
  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.webinars.remove(id);
    return { ok: true };
  }
}
