import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '../config/config.module';
import { JobModule } from '../job/job.module';
import { LogModule } from '../log/log.module';
import { TicketModule } from '../ticket/ticket.module';
import { Web3Module } from '../web3/web3.module';
import { RoundService } from './round.service';
import { ROUND_INFO_MODEL, RoundInfoSchema } from './schemas/round-info.schema';
import { ROUND_MODEL, RoundSchema } from './schemas/round.schema';
import { RoundController } from './round.controller';
import { RoundSchedule } from './round.schedule';
import { RoundProcessor } from './round.processor';
import { BullModule } from '@nestjs/bullmq';
import { ROUND_PROCESSOR } from 'src/common/constants/jobs/round';

@Module({
  imports: [
    BullModule.registerQueue({ name: ROUND_PROCESSOR }),
    MongooseModule.forFeature([
      { name: ROUND_INFO_MODEL, schema: RoundInfoSchema },
      { name: ROUND_MODEL, schema: RoundSchema },
    ]),
    forwardRef(() => Web3Module),
    forwardRef(() => TicketModule),
    forwardRef(() => JobModule),
    ConfigModule,
    LogModule,
  ],
  controllers: [RoundController],
  providers: [
    RoundService,
    RoundSchedule,
    ...(process.env.EXCLUDE_QUEUE === 'true' ? [] : [RoundProcessor]),
  ],
  exports: [RoundService, RoundSchedule],
})
export class RoundModule {}
