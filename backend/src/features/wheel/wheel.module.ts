import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WheelPrize } from './infrastructure/wheel-prize.entity';
import { WheelSpin } from './infrastructure/wheel-spin.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { WheelService } from './application/wheel.service';
import { ViewerWheelController } from './presentation/viewer-wheel.controller';
import { AdminWheelController } from './presentation/admin-wheel.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([WheelPrize, WheelSpin, WebinarUser, Webinar]),
    AuthModule,
  ],
  controllers: [ViewerWheelController, AdminWheelController],
  providers: [WheelService],
  exports: [WheelService],
})
export class WheelModule {}
