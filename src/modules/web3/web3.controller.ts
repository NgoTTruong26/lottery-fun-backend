import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { ApiOperation } from '@nestjs/swagger';
import { Public } from 'src/common/decorators/set-metadata.decorator';
import { Web3Service } from './web3.service';
import { IGetTicket } from './interfaces/parsed-ticket.interface';

@Public()
@Controller('web3')
export class Web3Controller {
  constructor(private readonly web3Service: Web3Service) {}

  @Get('ticketId')
  @ApiOperation({ summary: `Get nonce of wallet address` })
  getCurrentTicketId() {
    return this.web3Service.currentTicketId();
  }

  @Post('ticket')
  @ApiOperation({ summary: 'User login by signature' })
  async login(@Body() loginDto: IGetTicket) {
    return await this.web3Service.getTicketsInRange(loginDto);
  }
}
