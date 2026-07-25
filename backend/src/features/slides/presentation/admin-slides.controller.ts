import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { SlidesService } from '../application/slides.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { AuthedAdmin, CurrentAdmin } from '../../auth/presentation/current-user.decorator';

class GotoSlideDto {
  @Type(() => Number) @IsInt() @Min(0)
  slideIndex: number;

  @IsOptional() @IsUUID()
  deckId?: string;
}

@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id')
export class AdminSlidesController {
  constructor(private readonly slides: SlidesService) {}

  @Post('decks')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB (TZ 3.5.1)
    }),
  )
  upload(
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentAdmin() admin: AuthedAdmin,
  ) {
    return this.slides.uploadDeck(id, file, admin.sub);
  }

  @Get('decks')
  list(@Param('id') id: string) {
    return this.slides.listDecks(id);
  }

  @Get('decks/:deckId')
  deck(@Param('deckId') deckId: string) {
    return this.slides.getDeck(deckId);
  }

  @Post('slide')
  goto(@Param('id') id: string, @Body() dto: GotoSlideDto) {
    return this.slides.goToSlide(id, dto.slideIndex, dto.deckId);
  }
}
