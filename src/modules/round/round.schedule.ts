import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import {
  DAILY_RANDOM_JOB,
  FINISH_ROUND_JOB,
  MONTHLY_RANDOM_JOB,
  ROUND_PROCESSOR,
  WEEKLY_RANDOM_JOB,
  BACKUP_OVERDUE_ROUNDS_JOB,
} from 'src/common/constants/jobs/round';
import { PoolType } from 'src/common/enums/pool-type.enum';

const JobPriority = {
  DAILY_RANDOM_JOB: 1,
  WEEKLY_RANDOM_JOB: 1,
  MONTHLY_RANDOM_JOB: 2,
  FINISH_ROUND_JOB: 2,
  BACKUP_OVERDUE_ROUNDS_JOB: 3,
};
@Injectable()
export class RoundSchedule {
  constructor(
    @InjectQueue(ROUND_PROCESSOR)
    private readonly roundQueue: Queue,
  ) {}

  // 3 PM every day
  @Cron('0 15 * * *', { timeZone: 'UTC' })
  async executeRandomDailyRoundsJob() {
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

  // 6 PM every monday
  @Cron('0 18 * * 1', { timeZone: 'UTC' })
  async executeRandomWeeklyRoundsJob() {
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

  // 9 PM every 1st day of month
  @Cron('0 21 1 * *', { timeZone: 'UTC' })
  async executeRandomMonthlyRoundsJob() {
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

  @Cron(CronExpression.EVERY_30_SECONDS)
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

  @Cron(CronExpression.EVERY_MINUTE)
  async backupOverdueRounds() {
    await this.roundQueue.add(
      BACKUP_OVERDUE_ROUNDS_JOB,
      {},
      {
        jobId: BACKUP_OVERDUE_ROUNDS_JOB,
        priority: JobPriority.BACKUP_OVERDUE_ROUNDS_JOB,
      },
    );
  }
}
