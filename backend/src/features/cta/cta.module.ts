import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CtaButton } from './infrastructure/cta-button.entity';
import { CtaClick } from './infrastructure/cta-click.entity';
import { WebinarUser } from '../viewers/infrastructure/webinar-user.entity';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { CtaService } from './application/cta.service';
import { ViewerCtaController } from './presentation/viewer-cta.controller';
import { AdminCtaController } from './presentation/admin-cta.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CtaButton, CtaClick, WebinarUser, Webinar]),
    AuthModule,
  ],
  controllers: [ViewerCtaController, AdminCtaController],
  providers: [CtaService],
  exports: [CtaService],
})
export class CtaModule {}
