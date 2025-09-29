import { Injectable } from '@nestjs/common';
import Web3, { Contract } from 'web3';
import { abi as LotteryFunContractABI } from 'src/common/contracts/LotteryFunContract.json';
import { ConfigService } from '../config/config.service';
import { IGetTicket } from './interfaces/get-ticket.interface';
import { IParsedTicket } from './interfaces/parsed-ticket.interface';
@Injectable()
export class Web3Service {
  private web3: Web3;
  private lotteryFunContract: Contract<typeof LotteryFunContractABI>;
  private lotteryFunContractAddress: string;

  constructor(private configService: ConfigService) {
    this.web3 = new Web3(this.configService.RPC_URL);
    this.lotteryFunContractAddress = this.configService.CONTRACT_ADDRESS;
    this.lotteryFunContract = new this.web3.eth.Contract(
      LotteryFunContractABI,
      this.lotteryFunContractAddress,
    );
  }

  async currentTicketId(): Promise<number> {
    try {
      const ticketID = await this.lotteryFunContract.methods.ticketId().call();
      return Number(ticketID);
    } catch (error) {
      console.error('Error fetching current ticket ID:', error);
      throw error;
    }
  }

  async getTicketsInRange(params: IGetTicket) {
    try {
      const tickets: Array<any> = [];
      const { start, end } = params;
      if (start > end) return;
      for (let ticketId = start; ticketId <= end; ticketId++) {
        const ticket = (await this.lotteryFunContract.methods
          .getTicket(ticketId)
          .call()) as IParsedTicket;

        if (ticket.owner !== '0x0000000000000000000000000000000000000000') {
          tickets.push({
            ticket_id: ticketId,
            address: ticket.owner,
            round: Number(ticket.roundId),
            picked_numbers: ticket.numbers.map((n) => Number(n)),
            pool_type: Number(ticket.ptype),
            is_claimed: ticket.claimed,
          });
        }
      }

      return tickets;
    } catch (error) {
      console.log(error);
    }
  }
}
