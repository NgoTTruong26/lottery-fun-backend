import { Processor, WorkerHost } from '@nestjs/bullmq';
import { forwardRef, Inject } from '@nestjs/common';
import {
  CALC_WINNING_COUNTS_JOB,
  JOB_PROCESSOR,
  SYNC_WEB3_ROUND_DAILY_JOB,
  SYNC_WEB3_ROUND_MONTHLY_JOB,
  SYNC_WEB3_ROUND_WEEKLY_JOB,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { TicketService } from '../ticket/ticket.service';
import { Job } from 'bullmq';
import { RoundService } from '../round/round.service';

@Processor(JOB_PROCESSOR)
export class JobProcessor extends WorkerHost {
  constructor(
    @Inject(forwardRef(() => TicketService))
    private readonly ticketService: TicketService,
    @Inject(forwardRef(() => RoundService))
    private readonly roundService: RoundService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<void> {
    switch (job.name) {
      case SYNC_WEB3_TICKET_JOB:
        await this.ticketService.syncWeb3Tickets();
        break;
      case SYNC_WEB3_ROUND_DAILY_JOB:
      case SYNC_WEB3_ROUND_WEEKLY_JOB:
      case SYNC_WEB3_ROUND_MONTHLY_JOB:
        await this.roundService.syncWeb3Rounds(job.data.pType);
        break;
      case CALC_WINNING_COUNTS_JOB:
        await this.roundService.calcRoundResults();
        break;
    }
  }
}
