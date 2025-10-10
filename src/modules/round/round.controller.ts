import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';
import { RoundListDto } from './dto/round-list.dto';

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
  @Get('syncWeb3Rounds')
  syncWeb3Rounds() {
    return this.roundService.syncWeb3Rounds(0);
  }

  @Public()
  @Get('excuteRandomNumberInRound')
  excuteRandomNumberInRound() {
    return this.roundService.excuteRandomNumberInRound(0);
  }

  @Public()
  @Get('upcoming')
  async upcoming() {
    return this.roundService.upcoming();
  }
}
