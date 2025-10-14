import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LogModule } from '../log/log.module';
import { Web3Module } from '../web3/web3.module';
import { OpenedPackService } from './opened-pack.service';

import {
  OPENED_PACK_MODEL,
  OpenedPackSchema,
} from './schema/opened-pack.schema';
import { ConfigModule } from '../config/config.module';
import { OpenedPackController } from './opened-pack.controller';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OPENED_PACK_MODEL, schema: OpenedPackSchema },
    ]),
    forwardRef(() => Web3Module),
    ConfigModule,
    LogModule,
  ],
  controllers: [OpenedPackController],
  providers: [OpenedPackService],
  exports: [OpenedPackService],
})
export class OpenedPackModule {}
