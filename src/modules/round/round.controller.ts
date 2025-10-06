import { Controller, Get } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';

@Public()
@Controller('round')
export class RoundController {
  constructor(private readonly roundService: RoundService) {}

  @Get()
  syncTickets() {
    return this.roundService.syncWeb3Rounds(0);
  }

  @Get('random')
  excuteRandomNumberInRound() {
    return this.roundService.excuteRandomNumberInRound(0);
  }
}
