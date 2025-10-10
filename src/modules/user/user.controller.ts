import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { Types } from 'mongoose';
import { User } from 'src/common/decorators/user.decorator';
import { UserDocument } from './schemas/user.schema';
import { UserService } from './user.service';
import { CreatedTicketsListDto } from './dto/created-tickets-list.dto';
import { TicketService } from '../ticket/ticket.service';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { UserLeaderboardDto } from './dto/user-leaderboard.dto';
import { UpdateProfileDto } from './dto/update-profile-dto';
import { GetActiveTicketsListDto } from './dto/get-active-tickets-list.dto';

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

  @Get('referral-count')
  referralCount(@User() user: UserDocument) {
    return this.userService.referralCount(user.address);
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
}
