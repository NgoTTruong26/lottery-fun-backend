import { Processor, WorkerHost } from '@nestjs/bullmq';
import {
  BACKUP_OVERDUE_ROUNDS_JOB,
  DAILY_RANDOM_JOB,
  MONTHLY_RANDOM_JOB,
  ROUND_PROCESSOR,
  WEEKLY_RANDOM_JOB,
} from 'src/common/constants/jobs/round';
import { RoundService } from './round.service';
import { Job } from 'bullmq';
import { FINISH_ROUND_JOB } from 'src/common/constants/jobs/round';

@Processor(ROUND_PROCESSOR, { concurrency: 1 })
export class RoundProcessor extends WorkerHost {
  constructor(private readonly roundService: RoundService) {
    super();
  }

  async process(job: Job<any, any, string>): Promise<void> {
    switch (job.name) {
      case DAILY_RANDOM_JOB:
      case WEEKLY_RANDOM_JOB:
      case MONTHLY_RANDOM_JOB:
        await this.roundService.executeRandomNumberInRound(job.data.pType);
        break;

      // execute finish round
      case FINISH_ROUND_JOB:
        await this.roundService.executeFinishRounds();
        break;

      // backup overdue round
      case BACKUP_OVERDUE_ROUNDS_JOB:
        await this.roundService.backupOverdueRounds();
        break;
    }
  }
}
