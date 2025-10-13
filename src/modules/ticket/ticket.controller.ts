import { Controller, Get, Query } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { TicketService } from './ticket.service';
import { TicketRecentDto } from './dto/ticket-recent.dto';

@Public()
@Controller('ticket')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Get('recent')
  recent(@Query() ticketRecentDto: TicketRecentDto) {
    return this.ticketService.getRecentTickets(
      Number(ticketRecentDto.pageNumber),
      Number(ticketRecentDto.pageSize),
    );
  }
}
