import { Processor, WorkerHost } from '@nestjs/bullmq';
import { forwardRef, Inject } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  CALC_REWARD_TICKET_JOB,
  CALC_WINNING_COUNTS_JOB,
  JOB_PROCESSOR,
  PROCESS_REFERRAL_ALL_BONUS_JOB,
  PROCESS_REFERRAL_COMMON_BONUS_JOB,
  PROCESS_REFERRAL_RARE_BONUS_JOB,
  SYNC_CONTRACT_EVENT_JOB,
  SYNC_TICKETS_AFTER_ROUND_FINISH_JOB,
  SYNC_WEB3_ROUND_DAILY_JOB,
  SYNC_WEB3_ROUND_MONTHLY_JOB,
  SYNC_WEB3_ROUND_WEEKLY_JOB,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { RoundService } from '../round/round.service';
import { SyncEventService } from '../sync-event/sync-event.service';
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
    @Inject(forwardRef(() => SyncEventService))
    private readonly syncEventService: SyncEventService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<void> {
    switch (job.name) {
      // sync ticket on chain
      case SYNC_WEB3_TICKET_JOB:
        await this.ticketService.syncWeb3Tickets();
        break;

      // sync ticket on chain
      // case SYNC_TICKETS_AFTER_ROUND_FINISH_JOB:
      //   await this.ticketService.syncTicketsAfterRoundFinish();
      //   break;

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

      // calc reward of tickets
      case CALC_REWARD_TICKET_JOB:
        await this.ticketService.processRewardTickets();
        break;

      // update referral bonus
      case PROCESS_REFERRAL_COMMON_BONUS_JOB:
      case PROCESS_REFERRAL_RARE_BONUS_JOB:
      case PROCESS_REFERRAL_ALL_BONUS_JOB:
        await this.userService.processReferralBonuses(job.data.referralType);
        break;

      case SYNC_CONTRACT_EVENT_JOB:
        await this.syncEventService.startSyncCrawlEvent();
        break;
    }
  }
}
