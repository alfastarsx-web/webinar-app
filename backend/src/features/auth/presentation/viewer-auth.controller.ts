import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from '../application/auth.service';
import { GuestDto, ViewerExchangeDto } from './dto/auth.dto';

@Controller('auth')
export class ViewerAuthController {
  constructor(private readonly auth: AuthService) {}

  /**
   * TZ: POST /api/v1/auth/webview — mobil ilova tokenini sessiya tokeniga almashtiradi.
   */
  @Post('webview')
  webview(@Body() dto: ViewerExchangeDto) {
    return this.auth.exchangeViewerToken(dto.token, dto.deviceType, dto.appVersion);
  }

  /** Mehmon/query sessiyasi — tokensiz ko'rish (iframe `?w=<id>&name=&userId=`). */
  @Post('guest')
  guest(@Body() dto: GuestDto) {
    return this.auth.guestSession(dto.webinarId, dto.userId, dto.name, dto.deviceType, dto.phone);
  }
}
