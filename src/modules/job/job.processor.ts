import { Processor, WorkerHost } from '@nestjs/bullmq';
import { forwardRef, Inject } from '@nestjs/common';
import {
  JOB_PROCESSOR,
  SYNC_WEB3_TICKET_JOB,
} from 'src/common/constants/jobs/job';
import { TicketService } from '../ticket/ticket.service';
import { Job } from 'bullmq';

@Processor(JOB_PROCESSOR)
export class JobProcessor extends WorkerHost {
  constructor(
    @Inject(forwardRef(() => TicketService))
    private readonly ticketService: TicketService,
  ) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<void> {
    switch (job.name) {
      case SYNC_WEB3_TICKET_JOB:
        await this.ticketService.syncWeb3Tickets();
        break;
    }
  }
}
