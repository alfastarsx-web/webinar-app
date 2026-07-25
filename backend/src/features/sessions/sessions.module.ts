import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebinarSession } from './infrastructure/webinar-session.entity';
import { SessionsService } from './application/sessions.service';

/** Global — gateway va hisobotlar sessiyalarga kirishi uchun. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([WebinarSession])],
  providers: [SessionsService],
  exports: [SessionsService, TypeOrmModule],
})
export class SessionsModule {}
