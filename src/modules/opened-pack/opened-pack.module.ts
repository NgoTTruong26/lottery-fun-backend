import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { OpenedPackService } from './opened-pack.service';

import { OpenedPackController } from './opened-pack.controller';
import {
  OPENED_PACK_MODEL,
  OpenedPackSchema,
} from './schema/opened-pack.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: OPENED_PACK_MODEL, schema: OpenedPackSchema },
    ]),
  ],
  controllers: [OpenedPackController],
  providers: [OpenedPackService],
  exports: [OpenedPackService],
})
export class OpenedPackModule {}
