import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SlideDeck } from './infrastructure/slide-deck.entity';
import { SlidePage } from './infrastructure/slide-page.entity';
import { Webinar } from '../webinars/infrastructure/webinar.entity';
import { SlidesService } from './application/slides.service';
import { StorageService } from './application/storage.service';
import { PdfConverterService } from './application/pdf-converter.service';
import { AdminSlidesController } from './presentation/admin-slides.controller';
import { ViewerSlidesController } from './presentation/viewer-slides.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [TypeOrmModule.forFeature([SlideDeck, SlidePage, Webinar]), AuthModule],
  controllers: [AdminSlidesController, ViewerSlidesController],
  providers: [SlidesService, StorageService, PdfConverterService],
  exports: [SlidesService],
})
export class SlidesModule {}
