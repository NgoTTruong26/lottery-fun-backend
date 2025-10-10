import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';
import { RoundListDto } from './dto/round-list.dto';
import { CurrentRoundDto } from './dto/current-round.dto';

@Public()
@Controller('round')
export class RoundController {
  constructor(private readonly roundService: RoundService) {}

  @Public()
  @Get('list')
  list(@Query() roundListDto: RoundListDto) {
    return this.roundService.list(
      roundListDto.pool_type,
      Number(roundListDto.pageNumber),
      Number(roundListDto.pageSize),
    );
  }

  @Public()
  @Get('upcoming')
  upcoming() {
    return this.roundService.upcoming();
  }

  @Public()
  @Get('current')
  currentRound(@Query() currentRoundDto: CurrentRoundDto) {
    return this.roundService.currentRound(currentRoundDto.pool_type);
  }
}
