import { Processor, WorkerHost } from '@nestjs/bullmq';
import { forwardRef, Inject } from '@nestjs/common';
import { Job } from 'bullmq';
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
import { RoundService } from '../round/round.service';
import { TicketService } from '../ticket/ticket.service';
import { UserService } from '../user/user.service';

@Processor(JOB_PROCESSOR)
export class JobProcessor extends WorkerHost {
  constructor(
    @Inject(forwardRef(() => TicketService))
    private readonly ticketService: TicketService,
    @Inject(forwardRef(() => RoundService))
    private readonly roundService: RoundService,
    @Inject(forwardRef(() => UserService))
    private readonly userService: UserService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<void> {
    switch (job.name) {
      // sync ticket on chain
      case SYNC_WEB3_TICKET_JOB:
        await this.ticketService.syncWeb3Tickets();
        break;

      // sync round on chain
      case SYNC_WEB3_ROUND_DAILY_JOB:
      case SYNC_WEB3_ROUND_WEEKLY_JOB:
      case SYNC_WEB3_ROUND_MONTHLY_JOB:
        await this.roundService.syncWeb3Rounds(job.data.pType);
        break;

      // calc winning count
      case CALC_WINNING_COUNTS_JOB:
        await this.roundService.calcRoundResults();
        break;

      // execute finsih round
      case FINISH_ROUND_JOB:
        await this.roundService.executeFinishRounds();
        break;

      // // claim referral bonus
      // case CLAIM_COMMON_BONUS_JOB:
      // case CLAIM_RARE_BONUS_JOB:
      //   await this.userService.claimBonuses(job.data.isCommon);
      //   break;

      // update referral bonus
      case PROCESS_REFERRAL_COMMON_BONUS_JOB:
      case PROCESS_REFERRAL_RARE_BONUS_JOB:
      case PROCESS_REFERRAL_ALL_BONUS_JOB:
        await this.userService.processReferralBonuses(job.data.referralType);
        break;
    }
  }
}
