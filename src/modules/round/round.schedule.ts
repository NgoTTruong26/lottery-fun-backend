import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import {
  DAILY_RANDOM_JOB,
  MONTHLY_RANDOM_JOB,
  ROUND_PROCESSOR,
  WEEKLY_RANDOM_JOB,
} from 'src/common/constants/jobs/round';
import { PoolType } from 'src/common/enums/pool-type.enum';

@Injectable()
export class RoundSchedule {
  constructor(
    @InjectQueue(ROUND_PROCESSOR)
    private readonly roundQueue: Queue,
  ) {
    this.executeRandomDailyRoundsJob();
    this.executeRandomWeeklyRoundsJob();
    this.executeRandomMonthlyRoundsJob();
  }

  @Cron('0 */3 * * * *')
  async executeRandomDailyRoundsJob() {
    await this.roundQueue.add(
      DAILY_RANDOM_JOB,
      {
        pType: PoolType.DAY,
      },
      { jobId: DAILY_RANDOM_JOB },
    );
  }

  @Cron('0 */7 * * * *')
  async executeRandomWeeklyRoundsJob() {
    await this.roundQueue.add(
      WEEKLY_RANDOM_JOB,
      {
        pType: PoolType.WEEK,
      },
      { jobId: WEEKLY_RANDOM_JOB },
    );
  }

  @Cron('0 */10 * * * *')
  async executeRandomMonthlyRoundsJob() {
    await this.roundQueue.add(
      MONTHLY_RANDOM_JOB,
      {
        pType: PoolType.MONTH,
      },
      { jobId: MONTHLY_RANDOM_JOB },
    );
  }
}
