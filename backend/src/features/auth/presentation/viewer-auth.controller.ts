import { Body, Controller, Post } from '@nestjs/common';
import { AuthService } from '../application/auth.service';
import { ViewerExchangeDto } from './dto/auth.dto';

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
}
