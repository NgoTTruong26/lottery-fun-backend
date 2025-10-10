import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import { FINISH_ROUND_JOB } from 'src/common/constants/jobs/job';
import {
  DAILY_RANDOM_JOB,
  MONTHLY_RANDOM_JOB,
  ROUND_PROCESSOR,
  WEEKLY_RANDOM_JOB,
} from 'src/common/constants/jobs/round';
import { PoolType } from 'src/common/enums/pool-type.enum';

const JobPriority = {
  DAILY_RANDOM_JOB: 1,
  WEEKLY_RANDOM_JOB: 1,
  MONTHLY_RANDOM_JOB: 1,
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

  @Cron(CronExpression.EVERY_5_MINUTES)
  async executeRandomDailyRoundsJob() {
    await this.roundQueue.add(
      DAILY_RANDOM_JOB,
      {
        pType: PoolType.DAY,
      },
      { jobId: DAILY_RANDOM_JOB, priority: JobPriority.DAILY_RANDOM_JOB },
    );
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async executeRandomWeeklyRoundsJob() {
    await this.roundQueue.add(
      WEEKLY_RANDOM_JOB,
      {
        pType: PoolType.WEEK,
      },
      { jobId: WEEKLY_RANDOM_JOB, priority: JobPriority.WEEKLY_RANDOM_JOB },
    );
  }

  @Cron(CronExpression.EVERY_30_MINUTES)
  async executeRandomMonthlyRoundsJob() {
    await this.roundQueue.add(
      MONTHLY_RANDOM_JOB,
      {
        pType: PoolType.MONTH,
      },
      { jobId: MONTHLY_RANDOM_JOB, priority: JobPriority.MONTHLY_RANDOM_JOB },
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async finishRoundsJob() {
    await this.roundQueue.add(
      FINISH_ROUND_JOB,
      {},
      {
        jobId: FINISH_ROUND_JOB,
        priority: JobPriority.FINISH_ROUND_JOB,
      },
    );
  }
}
