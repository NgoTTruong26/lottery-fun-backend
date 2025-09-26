import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';

import { LOGS_MODEL, LogSchema } from './schemas/log.schema';
import { LogService } from './log.service';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: LOGS_MODEL, schema: LogSchema }]),
  ],
  providers: [LogService],
  exports: [LogService],
})
export class LogModule {}
