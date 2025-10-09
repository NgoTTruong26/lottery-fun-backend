import { forwardRef, Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module';
import { OpenedPackModule } from '../opened-pack/opened-pack.module';
import { ContractModule } from '../contract/contract.module';
import { SyncEventController } from './sync-event.controller';
import { SyncEventService } from './sync-event.service';

@Module({
  imports: [
    forwardRef(() => ConfigModule),
    forwardRef(() => OpenedPackModule),
    forwardRef(() => ContractModule),
  ],
  controllers: [SyncEventController],
  providers: [SyncEventService],
  exports: [SyncEventService],
})
export class SyncEventModule {}
