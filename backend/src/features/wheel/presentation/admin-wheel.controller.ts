import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { WheelService } from '../application/wheel.service';
import { CreatePrizeDto, UpdatePrizeDto, WheelConfigDto } from './dto/wheel.dto';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';

@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id/wheel')
export class AdminWheelController {
  constructor(private readonly wheel: WheelService) {}

  @Get()
  state(@Param('id') id: string) {
    return this.wheel.adminState(id);
  }

  @Get('winners')
  winners(@Param('id') id: string) {
    return this.wheel.winners(id);
  }

  @Patch('config')
  config(@Param('id') id: string, @Body() dto: WheelConfigDto) {
    return this.wheel.setConfig(id, dto);
  }

  @Post('prizes')
  create(@Param('id') id: string, @Body() dto: CreatePrizeDto) {
    return this.wheel.createPrize(id, dto);
  }

  @Patch('prizes/:prizeId')
  update(@Param('prizeId') prizeId: string, @Body() dto: UpdatePrizeDto) {
    return this.wheel.updatePrize(prizeId, dto);
  }

  @Delete('prizes/:prizeId')
  remove(@Param('prizeId') prizeId: string) {
    return this.wheel.removePrize(prizeId);
  }
}
