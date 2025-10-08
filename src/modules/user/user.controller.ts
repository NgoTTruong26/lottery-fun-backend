import { Controller, Get, Query } from '@nestjs/common';
import { Types } from 'mongoose';
import { User } from 'src/common/decorators/user.decorator';
import { UserDocument } from './schemas/user.schema';
import { UserService } from './user.service';
import { CreatedTicketsListDto } from './dto/created-tickets-list.dto';
import { TicketService } from '../ticket/ticket.service';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { UserLeaderboardDto } from './dto/user-leaderboard.dto';

@Controller('user')
export class UserController {
  constructor(
    private readonly userService: UserService,
    private readonly ticketService: TicketService,
  ) {}

  @Get('me')
  getMe(@User() user: UserDocument) {
    return this.userService.getMe(new Types.ObjectId(user._id));
  }

  @Public()
  @Get('count')
  async countAllUsers() {
    return this.userService.countAllUsers();
  }

  @Get('created-tickets')
  createdCoins(
    @User() user: UserDocument,
    @Query() createdTicketsListDto: CreatedTicketsListDto,
  ) {
    return this.ticketService.getCreatedTickets(
      user.address,
      createdTicketsListDto,
    );
  }

  @Public()
  @Get('leaderboard')
  leaderboard(@Query() userLeaderboardDto: UserLeaderboardDto) {
    return this.ticketService.leaderboard(
      userLeaderboardDto.pool_type,
      Number(userLeaderboardDto.pageNumber),
      Number(userLeaderboardDto.pageSize),
    );
  }

  // @Public()
  // @Get()
  // getUsersAvailableToClaimCommonBonus() {
  //   return this.userService.getUsersEligibleWithReferral(true);
  // }

  @Public()
  @Get('processReferralBonuses')
  processReferralBonuses() {
    return this.userService.processReferralBonuses(0);
  }

  // @Public()
  // @Get('claimCommonBonuses')
  // claimCommonBonuses() {
  //   return this.userService.claimBonuses(false);
  // }
}
