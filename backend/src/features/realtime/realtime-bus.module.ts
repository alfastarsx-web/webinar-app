import { Global, Module } from '@nestjs/common';
import { RealtimeBus } from './realtime-bus';

/**
 * Global — har bir feature moduli import qilmasdan RealtimeBus'ni inject qila oladi.
 */
@Global()
@Module({
  providers: [RealtimeBus],
  exports: [RealtimeBus],
})
export class RealtimeBusModule {}
