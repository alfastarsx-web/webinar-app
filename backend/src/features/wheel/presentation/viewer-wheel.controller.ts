import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { WheelService } from '../application/wheel.service';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';
import {
  AuthedViewer,
  CurrentViewer,
} from '../../auth/presentation/current-user.decorator';

@UseGuards(ViewerAuthGuard)
@Controller('webinars/:id/wheel')
export class ViewerWheelController {
  constructor(private readonly wheel: WheelService) {}

  @Get()
  wheel_(@Param('id') id: string, @CurrentViewer() viewer: AuthedViewer) {
    return this.wheel.publicWheel(id, viewer.sub);
  }

  @Post('spin')
  spin(@Param('id') id: string, @CurrentViewer() viewer: AuthedViewer) {
    return this.wheel.spin(id, { id: viewer.sub, name: viewer.name });
  }
}
