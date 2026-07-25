import { Global, Module } from '@nestjs/common';
import { PresenceService } from './presence.service';

/** Global — PresenceService'ni chat, cta va gateway modullari inject qila oladi. */
@Global()
@Module({
  providers: [PresenceService],
  exports: [PresenceService],
})
export class PresenceModule {}
