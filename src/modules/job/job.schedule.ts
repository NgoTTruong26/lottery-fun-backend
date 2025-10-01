import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import {
  CALC_WINNING_COUNTS_JOB,
  JOB_PROCESSOR,
  SYNC_WEB3_ROUND_DAILY_JOB,
  SYNC_WEB3_ROUND_MONTHLY_JOB,
  SYNC_WEB3_ROUND_WEEKLY_JOB,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { Queue } from 'bullmq';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PoolType } from 'src/common/enums/pooly-type.enum';
const JobPriority = {
  SYNC_WEB3_TICKET_JOB: 1,
  SYNC_WEB3_ROUND_DAILY_JOB: 1,
  SYNC_WEB3_ROUND_WEEKLY_JOB: 1,
  SYNC_WEB3_ROUND_MONTHLY_JOB: 1,
  CALC_WINNING_COUNTS_JOB: 1,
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

  // @Cron(CronExpression.EVERY_MINUTE)
  // async syncWeb3RoundResultDaily() {
  //   await this.jobQueue.add(
  //     SYNC_WEB3_ROUND_DAILY_JOB,
  //     { pType: PoolType.DAY },
  //     {
  //       jobId: SYNC_WEB3_ROUND_DAILY_JOB,
  //       priority: JobPriority.SYNC_WEB3_ROUND_DAILY_JOB,
  //     },
  //   );
  // }

  // @Cron(CronExpression.EVERY_12_HOURS)
  // async syncWeb3RoundResultWeekly() {
  //   await this.jobQueue.add(
  //     SYNC_WEB3_ROUND_WEEKLY_JOB,
  //     { pType: PoolType.WEEK },
  //     {
  //       jobId: SYNC_WEB3_ROUND_WEEKLY_JOB,
  //       priority: JobPriority.SYNC_WEB3_ROUND_WEEKLY_JOB,
  //     },
  //   );
  // }

  // @Cron(CronExpression.EVERY_WEEK)
  // async syncWeb3RoundResultMonthly() {
  //   await this.jobQueue.add(
  //     SYNC_WEB3_ROUND_MONTHLY_JOB,
  //     { pType: PoolType.MONTH },
  //     {
  //       jobId: SYNC_WEB3_ROUND_MONTHLY_JOB,
  //       priority: JobPriority.SYNC_WEB3_ROUND_MONTHLY_JOB,
  //     },
  //   );
  // }

  // @Cron(CronExpression.EVERY_10_MINUTES)
  // async calcRoundResultsJob() {
  //   await this.jobQueue.add(
  //     CALC_WINNING_COUNTS_JOB,
  //     {},
  //     {
  //       jobId: CALC_WINNING_COUNTS_JOB,
  //       priority: JobPriority.CALC_WINNING_COUNTS_JOB,
  //     },
  //   );
  // }
}
