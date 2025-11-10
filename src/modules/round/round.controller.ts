import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { RoundService } from './round.service';
import { RequestPoolTypeDto } from './dto/request-pool-type.dto';
import { RoundListDto } from './dto/round-list.dto';
import { UserDocument } from '../user/schemas/user.schema';
import { User } from 'src/common/decorators/user.decorator';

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
  @Get('latest')
  latest(@Query() requestPoolTypeDto: RequestPoolTypeDto) {
    return this.roundService.latest(requestPoolTypeDto.pool_type);
  }

  @Get('latest-auth')
  latestAuth(
    @User() user: UserDocument,
    @Query() requestPoolTypeDto: RequestPoolTypeDto,
  ) {
    return this.roundService.latest(requestPoolTypeDto.pool_type, user.address);
  }

  @Public()
  @Get('current')
  currentRound(@Query() requestPoolTypeDto: RequestPoolTypeDto) {
    return this.roundService.currentRound(requestPoolTypeDto.pool_type);
  }

  @Public()
  @Get('execute-random-number')
  executeRandomNumberInRound(@Query() requestPoolTypeDto: RequestPoolTypeDto) {
    return this.roundService.executeRandomNumberInRound(
      requestPoolTypeDto.pool_type,
    );
  }
}
