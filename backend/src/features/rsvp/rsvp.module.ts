import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebinarRsvp } from './infrastructure/webinar-rsvp.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { RsvpService } from './application/rsvp.service';
import {
  AdminRsvpController,
  ViewerRsvpController,
} from './presentation/rsvp.controllers';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([WebinarRsvp, WebinarUser]), AuthModule],
  controllers: [ViewerRsvpController, AdminRsvpController],
  providers: [RsvpService],
})
export class RsvpModule {}
