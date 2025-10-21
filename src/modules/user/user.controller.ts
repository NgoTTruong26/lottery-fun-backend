import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Types } from 'mongoose';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { User } from 'src/common/decorators/user.decorator';
import { TicketService } from '../ticket/ticket.service';
import { ClaimReferralDto } from './dto/claim-referral.dto';
import { CreatedTicketsListDto } from './dto/created-tickets-list.dto';
import { GetActiveTicketsListDto } from './dto/get-active-tickets-list.dto';
import { UpdateProfileDto } from './dto/update-profile-dto';
import { UserLeaderboardDto } from './dto/user-leaderboard.dto';
import { UserDocument } from './schemas/user.schema';
import { UserService } from './user.service';
import { InsertUsersDto } from './dto/insert-users.dto';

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
  createdTickets(
    @User() user: UserDocument,
    @Query() createdTicketsListDto: CreatedTicketsListDto,
  ) {
    return this.ticketService.getCreatedTickets(
      user.address,
      createdTicketsListDto,
    );
  }

  @Get('active-tickets')
  getActiveTickets(
    @User() user: UserDocument,
    @Query() getActiveTicketsListDto: GetActiveTicketsListDto,
  ) {
    const { pool_type, round_id, pageNumber, pageSize } =
      getActiveTicketsListDto;
    return this.ticketService.getActiveTickets(
      user.address,
      Number(pool_type),
      Number(round_id),
      Number(pageNumber),
      Number(pageSize),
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

  @Get('referral-info')
  referralInfo(@User() user: UserDocument) {
    return this.userService.referralInfo(user.address);
  }

  @Post('update-profile')
  updateProfile(
    @User() user: UserDocument,
    @Body() updateProlifeDto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(
      new Types.ObjectId(user._id),
      updateProlifeDto,
    );
  }

  @Post('claim-referral')
  claimReferral(
    @User() user: UserDocument,
    @Body() claimReferralDto: ClaimReferralDto,
  ) {
    return this.userService.claimReferral(
      user.address,
      claimReferralDto.referral_type,
    );
  }

  @Get('reward-summary')
  rewardSummary(@User() user: UserDocument) {
    return this.ticketService.getRewardSummaryByAddress(user.address);
  }

  @Public()
  @Post()
  insertUsers(@Body() insertUsersDto: InsertUsersDto) {
    return this.userService.insertUsers(insertUsersDto.listAddress);
  }
}
