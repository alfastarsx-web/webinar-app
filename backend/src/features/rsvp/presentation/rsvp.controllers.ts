import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsBoolean } from 'class-validator';
import { RsvpService } from '../application/rsvp.service';
import { JwtAuthGuard } from '../../auth/presentation/jwt-auth.guard';
import { ViewerAuthGuard } from '../../auth/presentation/viewer-auth.guard';
import {
  AuthedViewer,
  CurrentViewer,
} from '../../auth/presentation/current-user.decorator';

class RsvpDto {
  @IsBoolean()
  attending: boolean;
}

@UseGuards(ViewerAuthGuard)
@Controller('webinars/:id/rsvp')
export class ViewerRsvpController {
  constructor(private readonly rsvp: RsvpService) {}

  @Get()
  mine(@Param('id') id: string, @CurrentViewer() viewer: AuthedViewer) {
    return this.rsvp.mine(id, viewer.sub);
  }

  @Post()
  set(
    @Param('id') id: string,
    @Body() dto: RsvpDto,
    @CurrentViewer() viewer: AuthedViewer,
  ) {
    return this.rsvp.set(id, { id: viewer.sub, name: viewer.name }, dto.attending);
  }
}

@UseGuards(JwtAuthGuard)
@Controller('admin/webinars/:id/rsvp')
export class AdminRsvpController {
  constructor(private readonly rsvp: RsvpService) {}

  @Get()
  list(@Param('id') id: string) {
    return this.rsvp.adminList(id);
  }
}
