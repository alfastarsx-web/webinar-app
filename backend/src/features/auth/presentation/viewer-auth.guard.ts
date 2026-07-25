import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TokenService } from '../application/token.service';

/**
 * Viewer route'larini himoya qiladi. Sessiya tokeni Authorization: Bearer <viewer token>
 * yoki `x-viewer-token` header orqali keladi (WebView).
 */
@Injectable()
export class ViewerAuthGuard implements CanActivate {
  constructor(private readonly tokens: TokenService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const token = this.extract(req);
    if (!token) throw new UnauthorizedException('Iltimos, ilovaga qayta kiring');

    try {
      const payload = this.tokens.verifyViewerSession(token);
      req.viewer = {
        sub: payload.sub,
        externalUserId: payload.externalUserId,
        name: payload.name,
        webinarId: payload.webinarId,
      };
      return true;
    } catch {
      throw new UnauthorizedException('Iltimos, ilovaga qayta kiring');
    }
  }

  private extract(req: { headers: Record<string, string | undefined> }): string | null {
    const custom = req.headers['x-viewer-token'];
    if (custom) return custom;
    const header = req.headers['authorization'];
    if (!header) return null;
    const [scheme, value] = header.split(' ');
    return scheme === 'Bearer' && value ? value : null;
  }
}
