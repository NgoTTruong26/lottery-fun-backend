import { Controller, Get, Query } from '@nestjs/common';
import { Types } from 'mongoose';
import { User } from 'src/common/decorators/user.decorator';
import { UserDocument } from './schemas/user.schema';
import { UserService } from './user.service';
import { CreatedTicketsListDto } from './dto/created-tickets-list.dto';
import { TicketService } from '../ticket/ticket.service';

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

  @Get('created-tickets')
  createdCoins(
    @User() user: UserDocument,
    @Query() createdTicketsListDto: CreatedTicketsListDto,
  ) {
    return this.ticketService.getCreatedTickets(
      user.address,
      Number(createdTicketsListDto.pageNumber),
      Number(createdTicketsListDto.pageSize),
    );
  }
}
