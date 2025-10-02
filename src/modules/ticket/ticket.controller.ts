import { Controller, Get } from '@nestjs/common';
import { TicketService } from './ticket.service';
import { Public } from 'src/common/decorators/set-metadata.decorator';

@Public()
@Controller('ticket')
export class TicketController {
  constructor(private readonly tickerService: TicketService) {}

  @Get()
  syncTickets() {
    return this.tickerService.syncWeb3Tickets();
  }

  @Get('getUnCalcRewardTickets')
  getUnCalcRewardTickets() {
    return this.tickerService.getUnCalcRewardTickets();
  }

  @Get('processRewardTickets')
  processRewardTickets() {
    return this.tickerService.processRewardTickets();
  }
}
