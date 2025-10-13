import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';
import { RequestPoolTypeDto } from './dto/request-pool-type.dto';
import { RoundListDto } from './dto/round-list.dto';

@Public()
@Controller('round')
export class RoundController {
  constructor(private readonly roundService: RoundService) {}

  @Get('list')
  list(@Query() roundListDto: RoundListDto) {
    return this.roundService.list(
      roundListDto.pool_type,
      Number(roundListDto.pageNumber),
      Number(roundListDto.pageSize),
    );
  }

  @Get('upcoming')
  upcoming() {
    return this.roundService.upcoming();
  }

  @Get('latest')
  latest(@Query() requestPoolTypeDto: RequestPoolTypeDto) {
    return this.roundService.latest(requestPoolTypeDto.pool_type);
  }

  @Get('current')
  currentRound(@Query() requestPoolTypeDto: RequestPoolTypeDto) {
    return this.roundService.currentRound(requestPoolTypeDto.pool_type);
  }
}
