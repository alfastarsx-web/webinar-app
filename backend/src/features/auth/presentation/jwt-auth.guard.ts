import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '../application/token.service';

/** Admin panel route'larini himoya qiladi: Authorization: Bearer <access token>. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const token = this.extract(req);
    if (!token) throw new UnauthorizedException('Token topilmadi');

    try {
      const payload = this.tokens.verifyAdminAccess(token);
      req.admin = { sub: payload.sub, email: payload.email, role: payload.role };
      return true;
    } catch {
      throw new UnauthorizedException('Token yaroqsiz yoki muddati o’tgan');
    }
  }

  private extract(req: { headers: Record<string, string | undefined> }): string | null {
    const header = req.headers['authorization'];
    if (!header) return null;
    const [scheme, value] = header.split(' ');
    return scheme === 'Bearer' && value ? value : null;
  }
}
