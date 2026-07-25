import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Webinar } from './infrastructure/webinar.entity';
import { WebinarsService } from './application/webinars.service';
import { AdminWebinarsController } from './presentation/admin-webinars.controller';
import { ViewerWebinarsController } from './presentation/viewer-webinars.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([Webinar]), AuthModule],
  controllers: [AdminWebinarsController, ViewerWebinarsController],
  providers: [WebinarsService],
  exports: [WebinarsService],
})
export class WebinarModule {}
