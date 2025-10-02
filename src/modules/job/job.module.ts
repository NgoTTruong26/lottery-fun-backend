import { BullModule } from '@nestjs/bullmq';
import { forwardRef, Module } from '@nestjs/common';
import { JOB_PROCESSOR } from 'src/common/constants/jobs/job';
import { TicketModule } from '../ticket/ticket.module';
import { JobSchedule } from './job.schedule';
import { JobProcessor } from './job.processor';
import { RoundModule } from '../round/round.module';
import { UserModule } from '../user/user.module';

@Module({
  imports: [
    BullModule.registerQueue({ name: JOB_PROCESSOR }),
    forwardRef(() => TicketModule),
    forwardRef(() => RoundModule),
    forwardRef(() => UserModule),
  ],
  providers: [
    JobSchedule,
    ...(process.env.EXCLUDE_QUEUE === 'true' ? [] : [JobProcessor]),
  ],
  exports: [JobSchedule],
})
export class JobModule {}
