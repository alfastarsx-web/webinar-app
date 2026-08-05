import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebinarSession } from '../sessions/infrastructure/webinar-session.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { ParticipantsService } from './application/participants.service';
import { AdminParticipantsController } from './presentation/admin-participants.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([WebinarSession, WebinarUser]), AuthModule],
  controllers: [AdminParticipantsController],
  providers: [ParticipantsService],
})
export class ParticipantsModule {}
