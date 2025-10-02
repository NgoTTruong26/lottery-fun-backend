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

@Module({
  imports: [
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
  providers: [RoundService],
  exports: [RoundService],
})
export class RoundModule {}
