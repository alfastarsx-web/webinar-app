import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AdminRole } from '../../../common/enums';

export interface AuthedAdmin {
  sub: string;
  email: string;
  role: AdminRole;
}

export interface AuthedViewer {
  sub: string; // webinar_users.id
  externalUserId: string;
  name: string;
  webinarId: string;
}

/** Request'dagi autentifikatsiyalangan admin (JwtAuthGuard o'rnatadi). */
export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthedAdmin => {
    const req = ctx.switchToHttp().getRequest();
    return req.admin;
  },
);

/** Request'dagi autentifikatsiyalangan viewer (ViewerAuthGuard o'rnatadi). */
export const CurrentViewer = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthedViewer => {
    const req = ctx.switchToHttp().getRequest();
    return req.viewer;
  },
);
