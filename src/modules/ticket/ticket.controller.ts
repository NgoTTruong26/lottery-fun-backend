import { Controller, Get, Param } from '@nestjs/common';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { TicketService } from './ticket.service';

@Public()
@Controller('ticket')
export class TicketController {
  constructor(private readonly ticketService: TicketService) {}

  @Get()
  syncWeb3Tickets() {
    return this.ticketService.syncWeb3Tickets();
  }
}
