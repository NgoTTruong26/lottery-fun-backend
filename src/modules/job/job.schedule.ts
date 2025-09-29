import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import {
  JOB_PROCESSOR,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
const JobPriority = {
  SYNC_WEB3_TICKET_JOB: 1,
};

@Injectable()
export class JobSchedule {
  constructor(
    @InjectQueue(JOB_PROCESSOR)
    private readonly jobQueue: Queue,
  ) {}

  // @Cron(CronExpression.EVERY_MINUTE)
  // async syncWeb3Tickets() {
  //   await this.jobQueue.add(
  //     SYNC_WEB3_TICKET_JOB,
  //     {},
  //     {
  //       jobId: SYNC_WEB3_TICKET_JOB,
  //       priority: JobPriority.SYNC_WEB3_TICKET_JOB,
  //     },
  //   );
  // }
}
