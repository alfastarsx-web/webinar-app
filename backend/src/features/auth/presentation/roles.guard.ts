import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AdminRole } from '../../../common/enums';
import { ROLES_KEY } from './roles.decorator';

/** JwtAuthGuard'dan keyin ishlaydi: route talab qilgan rollarni tekshiradi. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<AdminRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest();
    const role: AdminRole | undefined = req.admin?.role;
    if (!role || !required.includes(role)) {
      throw new ForbiddenException('Bu amal uchun huquqingiz yetarli emas');
    }
    return true;
  }
}
