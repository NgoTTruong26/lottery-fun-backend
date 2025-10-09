import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LogModule } from '../log/log.module';
import { Web3Module } from '../web3/web3.module';
import { OpenedPackService } from './opened-pack.service';
import {
  OPENED_PACK_INFO_MODEL,
  OpenedPackInfoSchema,
} from './schemas/opened-pack-info.schema';
import {
  OPENED_PACK_MODEL,
  OpenedPackSchema,
} from './schemas/opened-pack.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OPENED_PACK_INFO_MODEL, schema: OpenedPackInfoSchema },
      { name: OPENED_PACK_MODEL, schema: OpenedPackSchema },
    ]),
    forwardRef(() => Web3Module),
    LogModule,
  ],
  providers: [OpenedPackService],
})
export class OpenedPackModule {}
