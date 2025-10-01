import { Controller, Get, Param } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';

@Public()
@Controller('round')
export class RoundController {
  constructor(private readonly roundService: RoundService) {}

  @Get(':pType')
  syncWeb3Rounds(@Param('pType') pType: number) {
    return this.roundService.syncWeb3Rounds(pType);
  }

  @Get()
  calcRoundResults() {
    return this.roundService.calcRoundResults();
  }
}
