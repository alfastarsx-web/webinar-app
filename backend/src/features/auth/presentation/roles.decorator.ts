import { SetMetadata } from '@nestjs/common';
import { AdminRole } from '../../../common/enums';

export const ROLES_KEY = 'roles';

/** Route uchun ruxsat etilgan rollarni belgilaydi. Bo'sh = har qanday autentifikatsiyalangan admin. */
export const Roles = (...roles: AdminRole[]) => SetMetadata(ROLES_KEY, roles);
