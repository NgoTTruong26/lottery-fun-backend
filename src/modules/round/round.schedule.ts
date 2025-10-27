import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { EVERY_1D_MS, EVERY_30D_MS, EVERY_7D_MS } from 'src/common/constants';
import {
  DAILY_RANDOM_JOB,
  FINISH_ROUND_JOB,
  MONTHLY_RANDOM_JOB,
  ROUND_PROCESSOR,
  WEEKLY_RANDOM_JOB,
} from 'src/common/constants/jobs/round';
import { PoolType } from 'src/common/enums/pool-type.enum';

const JobPriority = {
  DAILY_RANDOM_JOB: 1,
  WEEKLY_RANDOM_JOB: 1,
  MONTHLY_RANDOM_JOB: 2,
  FINISH_ROUND_JOB: 2,
};
@Injectable()
export class RoundSchedule {
  constructor(
    @InjectQueue(ROUND_PROCESSOR)
    private readonly roundQueue: Queue,
  ) {
    this.executeRandomDailyRoundsJob();
    this.executeRandomWeeklyRoundsJob();
    this.executeRandomMonthlyRoundsJob();
    this.finishRoundsJob();
  }

  // 3 PM every day
  async executeRandomDailyRoundsJob() {
    await this.roundQueue.add(
      DAILY_RANDOM_JOB,
      {
        pType: PoolType.DAY,
      },
      {
        repeat: {
          every: EVERY_1D_MS,
          startDate: new Date().setUTCHours(15, 0, 0, 0),
        },
        jobId: DAILY_RANDOM_JOB,
        priority: JobPriority.DAILY_RANDOM_JOB,
      },
    );
  }

  // 6 PM every 7 days
  async executeRandomWeeklyRoundsJob() {
    await this.roundQueue.add(
      WEEKLY_RANDOM_JOB,
      {
        pType: PoolType.WEEK,
      },
      {
        repeat: {
          every: EVERY_7D_MS,
          startDate: new Date().setUTCHours(18, 0, 0, 0),
        },
        jobId: WEEKLY_RANDOM_JOB,
        priority: JobPriority.WEEKLY_RANDOM_JOB,
      },
    );
  }

  // 9 PM every month
  async executeRandomMonthlyRoundsJob() {
    await this.roundQueue.add(
      MONTHLY_RANDOM_JOB,
      {
        pType: PoolType.MONTH,
      },
      {
        repeat: {
          every: EVERY_30D_MS,
          startDate: new Date().setUTCHours(21, 0, 0, 0),
        },
        jobId: MONTHLY_RANDOM_JOB,
        priority: JobPriority.MONTHLY_RANDOM_JOB,
      },
    );
  }

  async finishRoundsJob() {
    await this.roundQueue.add(
      FINISH_ROUND_JOB,
      {},
      {
        repeat: {
          every: 1 * 60 * 1000,
          tz: 'UTC',
        },
        jobId: FINISH_ROUND_JOB,
        priority: JobPriority.FINISH_ROUND_JOB,
      },
    );
  }
}
