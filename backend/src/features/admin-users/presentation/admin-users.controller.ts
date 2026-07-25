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
import { AdminUsersService } from '../application/admin-users.service';
import { AuditService } from '../../audit/application/audit.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../../auth/presentation/roles.guard';
import { Roles } from '../../auth/presentation/roles.decorator';
import { AdminRole } from '../../../common/enums';
import { AuthedAdmin, CurrentAdmin } from '../../auth/presentation/current-user.decorator';
import { CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';

/** Foydalanuvchi/moderator boshqaruvi — faqat admin (TZ 3.9). */
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(AdminRole.Admin)
@Controller('admin/users')
export class AdminUsersController {
  constructor(
    private readonly users: AdminUsersService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Post()
  create(@Body() dto: CreateAdminUserDto, @CurrentAdmin() admin: AuthedAdmin) {
    return this.users.create(dto, admin.sub);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateAdminUserDto, @CurrentAdmin() admin: AuthedAdmin) {
    return this.users.update(id, dto, admin.sub);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentAdmin() admin: AuthedAdmin) {
    await this.users.remove(id, admin.sub);
    return { ok: true };
  }

  @Get('audit/log')
  auditLog() {
    return this.audit.list();
  }
}
