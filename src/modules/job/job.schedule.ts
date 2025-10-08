import { InjectQueue } from '@nestjs/bullmq';
import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Queue } from 'bullmq';
import {
  CALC_WINNING_COUNTS_JOB,
  FINISH_ROUND_JOB,
  JOB_PROCESSOR,
  PROCESS_REFERRAL_ALL_BONUS_JOB,
  PROCESS_REFERRAL_COMMON_BONUS_JOB,
  PROCESS_REFERRAL_RARE_BONUS_JOB,
  SYNC_WEB3_ROUND_DAILY_JOB,
  SYNC_WEB3_ROUND_MONTHLY_JOB,
  SYNC_WEB3_ROUND_WEEKLY_JOB,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { PoolType } from 'src/common/enums/pool-type.enum';
import { ReferralType } from 'src/common/enums/referral-type.enum';
const JobPriority = {
  SYNC_WEB3_TICKET_JOB: 1,
  SYNC_WEB3_ROUND_DAILY_JOB: 1,
  SYNC_WEB3_ROUND_WEEKLY_JOB: 1,
  SYNC_WEB3_ROUND_MONTHLY_JOB: 1,
  CALC_WINNING_COUNTS_JOB: 1,
  CLAIM_COMMON_BONUS_JOB: 3,
  CLAIM_RARE_BONUS_JOB: 3,
  PROCESS_REFERRAL_COMMON_BONUS_JOB: 2,
  PROCESS_REFERRAL_RARE_BONUS_JOB: 2,
  PROCESS_REFERRAL_ALL_BONUS_JOB: 2,
  FINISH_ROUND_JOB: 1,
};

@Injectable()
export class JobSchedule {
  constructor(
    @InjectQueue(JOB_PROCESSOR)
    private readonly jobQueue: Queue,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async syncWeb3Tickets() {
    await this.jobQueue.add(
      SYNC_WEB3_TICKET_JOB,
      {},
      {
        jobId: SYNC_WEB3_TICKET_JOB,
        priority: JobPriority.SYNC_WEB3_TICKET_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async syncWeb3RoundResultDaily() {
    await this.jobQueue.add(
      SYNC_WEB3_ROUND_DAILY_JOB,
      { pType: PoolType.DAY },
      {
        jobId: SYNC_WEB3_ROUND_DAILY_JOB,
        priority: JobPriority.SYNC_WEB3_ROUND_DAILY_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async syncWeb3RoundResultWeekly() {
    await this.jobQueue.add(
      SYNC_WEB3_ROUND_WEEKLY_JOB,
      { pType: PoolType.WEEK },
      {
        jobId: SYNC_WEB3_ROUND_WEEKLY_JOB,
        priority: JobPriority.SYNC_WEB3_ROUND_WEEKLY_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_MINUTE)
  async syncWeb3RoundResultMonthly() {
    await this.jobQueue.add(
      SYNC_WEB3_ROUND_MONTHLY_JOB,
      { pType: PoolType.MONTH },
      {
        jobId: SYNC_WEB3_ROUND_MONTHLY_JOB,
        priority: JobPriority.SYNC_WEB3_ROUND_MONTHLY_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async calcRoundResultsJob() {
    await this.jobQueue.add(
      CALC_WINNING_COUNTS_JOB,
      {},
      {
        jobId: CALC_WINNING_COUNTS_JOB,
        priority: JobPriority.CALC_WINNING_COUNTS_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async finishRoundsJob() {
    await this.jobQueue.add(
      FINISH_ROUND_JOB,
      {},
      {
        jobId: FINISH_ROUND_JOB,
        priority: JobPriority.FINISH_ROUND_JOB,
      },
    );
  }

  // @Cron(CronExpression.EVERY_30_MINUTES)
  // async claimCommonBonusJob() {
  //   await this.jobQueue.add(
  //     CLAIM_COMMON_BONUS_JOB,
  //     { isCommon: true },
  //     {
  //       jobId: CLAIM_COMMON_BONUS_JOB,
  //       priority: JobPriority.CLAIM_COMMON_BONUS_JOB,
  //     },
  //   );
  // }

  // @Cron(CronExpression.EVERY_30_MINUTES)
  // async claimRareBonusJob() {
  //   await this.jobQueue.add(
  //     CLAIM_RARE_BONUS_JOB,
  //     { isCommon: false },
  //     {
  //       jobId: CLAIM_RARE_BONUS_JOB,
  //       priority: JobPriority.CLAIM_RARE_BONUS_JOB,
  //     },
  //   );
  // }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async processReferralCommonBonus() {
    await this.jobQueue.add(
      PROCESS_REFERRAL_COMMON_BONUS_JOB,
      {
        referralType: ReferralType.COMMON,
      },
      {
        jobId: PROCESS_REFERRAL_COMMON_BONUS_JOB,
        priority: JobPriority.PROCESS_REFERRAL_COMMON_BONUS_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async processReferralRareBonus() {
    await this.jobQueue.add(
      PROCESS_REFERRAL_RARE_BONUS_JOB,
      {
        referralType: ReferralType.RARE,
      },
      {
        jobId: PROCESS_REFERRAL_RARE_BONUS_JOB,
        priority: JobPriority.PROCESS_REFERRAL_RARE_BONUS_JOB,
      },
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async processReferralAllBonus() {
    await this.jobQueue.add(
      PROCESS_REFERRAL_ALL_BONUS_JOB,
      {
        referralType: ReferralType.ALL,
      },
      {
        jobId: PROCESS_REFERRAL_ALL_BONUS_JOB,
        priority: JobPriority.PROCESS_REFERRAL_ALL_BONUS_JOB,
      },
    );
  }
}
