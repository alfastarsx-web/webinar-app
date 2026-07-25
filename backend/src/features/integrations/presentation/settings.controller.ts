import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { IsOptional, IsString } from 'class-validator';
import { SETTING_KEYS, SettingsService } from '../application/settings.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { Roles } from '../../auth/presentation/roles.decorator';
import { AdminRole } from '../../../common/enums';

class UpdateSettingsDto {
  @IsOptional() @IsString()
  webhookUrl?: string;
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.Admin)
@Controller('admin/settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get()
  async get() {
    return { webhookUrl: await this.settings.get(SETTING_KEYS.webhookUrl) };
  }

  @Patch()
  async update(@Body() dto: UpdateSettingsDto) {
    if (dto.webhookUrl !== undefined) {
      await this.settings.set(SETTING_KEYS.webhookUrl, dto.webhookUrl || null);
    }
    return { ok: true, webhookUrl: await this.settings.get(SETTING_KEYS.webhookUrl) };
  }
}
