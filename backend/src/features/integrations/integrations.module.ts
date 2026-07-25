import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppSetting } from './infrastructure/app-setting.entity';
import { SettingsService } from './application/settings.service';
import { WebhookService } from './application/webhook.service';
import { SettingsController } from './presentation/settings.controller';
import { AuthModule } from '../auth/auth.module';

/** Global — CTA (lead webhook) va admin (sozlamalar) foydalanadi. */
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([AppSetting]), AuthModule],
  controllers: [SettingsController],
  providers: [SettingsService, WebhookService],
  exports: [SettingsService, WebhookService],
})
export class IntegrationsModule {}
