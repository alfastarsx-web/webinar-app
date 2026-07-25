import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminUser } from '../admin-users/infrastructure/admin-user.entity';
import { RefreshToken } from './infrastructure/refresh-token.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { AuthService } from './application/auth.service';
import { TokenService } from './application/token.service';
import { AdminAuthController } from './presentation/admin-auth.controller';
import { ViewerAuthController } from './presentation/viewer-auth.controller';
import { JwtAuthGuard } from './presentation/jwt-auth.guard';
import { RolesGuard } from './presentation/roles.guard';
import { ViewerAuthGuard } from './presentation/viewer-auth.guard';

@Module({
  imports: [
    JwtModule.register({}),
    TypeOrmModule.forFeature([AdminUser, RefreshToken, WebinarUser, Webinar]),
  ],
  controllers: [AdminAuthController, ViewerAuthController],
  providers: [AuthService, TokenService, JwtAuthGuard, RolesGuard, ViewerAuthGuard],
  exports: [AuthService, TokenService, JwtAuthGuard, RolesGuard, ViewerAuthGuard],
})
export class AuthModule {}
