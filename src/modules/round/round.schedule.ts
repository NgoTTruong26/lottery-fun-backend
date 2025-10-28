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
  @Cron('0 15 * * *', { timeZone: 'UTC' })
  async executeRandomDailyRoundsJob() {
    const now = new Date();
    const utcHour = now.getUTCHours();

    if (utcHour !== 15) {
      return;
    }
    await this.roundQueue.add(
      DAILY_RANDOM_JOB,
      {
        pType: PoolType.DAY,
      },
      {
        jobId: DAILY_RANDOM_JOB,
        priority: JobPriority.DAILY_RANDOM_JOB,
      },
    );
  }

  // 6 PM every 7 days
  @Cron('0 18 */7 * *', { timeZone: 'UTC' })
  async executeRandomWeeklyRoundsJob() {
    const now = new Date();
    const utcHour = now.getUTCHours();
    if (utcHour !== 18) {
      return;
    }

    await this.roundQueue.add(
      WEEKLY_RANDOM_JOB,
      {
        pType: PoolType.WEEK,
      },
      {
        jobId: WEEKLY_RANDOM_JOB,
        priority: JobPriority.WEEKLY_RANDOM_JOB,
      },
    );
  }

  // 9 PM every month
  @Cron('0 21 1 * *', { timeZone: 'UTC' })
  async executeRandomMonthlyRoundsJob() {
    const now = new Date();
    const utcHour = now.getUTCHours();
    if (utcHour !== 21) {
      return;
    }

    await this.roundQueue.add(
      MONTHLY_RANDOM_JOB,
      {
        pType: PoolType.MONTH,
      },
      {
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
