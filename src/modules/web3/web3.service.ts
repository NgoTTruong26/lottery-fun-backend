import { Injectable } from '@nestjs/common';
import Web3, { Contract } from 'web3';
import { abi as LotteryFunContractABI } from 'src/common/contracts/LotteryFunContract.json';
import { ConfigService } from '../config/config.service';
import {
  IGetTicket,
  IParsedTicket,
} from './interfaces/parsed-ticket.interface';
import { ZERO_ADDRESS } from 'src/common/constants';
import { PoolType } from 'src/common/enums/pooly-type.enum';
import { IGetRound, IParsedRound } from './interfaces/parsed-round.interface';
import { IFinishRound } from './interfaces/finish-round.interface';
import { ethers } from 'ethers';
@Injectable()
export class Web3Service {
  private web3: Web3;
  private lotteryFunContract: Contract<typeof LotteryFunContractABI>;
  private lotteryFunContractAddress: string;
  private operatorAccount: ethers.Wallet;

  constructor(private configService: ConfigService) {
    this.web3 = new Web3(this.configService.RPC_URL);
    this.operatorAccount = new ethers.Wallet(
      this.configService.OPERATOR_PRIVATE_KEY,
    );

    this.web3.eth.accounts.wallet.add(this.operatorAccount.privateKey);
    this.web3.eth.defaultAccount = this.operatorAccount.address;

    this.lotteryFunContractAddress = this.configService.CONTRACT_ADDRESS;
    this.lotteryFunContract = new this.web3.eth.Contract(
      LotteryFunContractABI,
      this.lotteryFunContractAddress,
    );
  }

  async getGasPrice() {
    const gasPrice = await this.web3.eth.getGasPrice();

    return `0x${(gasPrice + 50_000_000_000n).toString(16)}`;
  }
  async getNonce(address: string): Promise<string> {
    const nonce = await this.web3.eth.getTransactionCount(address, 'pending');

    return `0x${Number(nonce).toString(16)}`;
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

  async currentRoundId(pType: PoolType): Promise<number> {
    try {
      const roundId = await this.lotteryFunContract.methods
        .rounds(pType)
        .call();
      return Number(roundId);
    } catch (error) {
      console.error('Error fetching current round Id:', error);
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

        if (ticket.owner !== ZERO_ADDRESS) {
          tickets.push({
            ticket_id: ticketId,
            address: ticket.owner,
            round_id: Number(ticket.roundId),
            picked_numbers: ticket.numbers.map((n) => Number(n)),
            pool_type: Number(ticket.ptype),
            is_claimed: ticket.claimed,
          });
        }
      }

      return tickets;
    } catch (error) {
      console.error('Error fetching tickets:', error);
      throw error;
    }
  }

  async getRoundsResultInRange(pType: PoolType, params: IGetRound) {
    try {
      const roundsResult: Array<any> = [];
      const { start, end } = params;
      let endRoundId = end;

      if (start > end) {
        return { roundsResult: [], endRoundId: start };
      }

      for (let roundId = start; roundId <= end; roundId++) {
        const round = (await this.lotteryFunContract.methods
          .getRoundResult(pType, roundId)
          .call()) as IParsedRound;

        if (Number(round._randomUsed) !== 0) {
          roundsResult.push({
            round_id: roundId,
            random_used: round._randomUsed,
            pool_balance: Number(round._poolBalance),
            winning_numbers: round._winningNumbers.map((n) => Number(n)),
            winning_counts: round._winningCounts.map((n) => Number(n)),
            pool_type: pType,
            is_public_winner: round.isPublicWinner,
          });
          endRoundId = roundId;
        }
      }

      return { roundsResult, endRoundId };
    } catch (error) {
      console.error('Error get round result:', error);
      throw error;
    }
  }

  async finishRound(params: IFinishRound) {
    try {
      const [gasPrice, nonce] = await Promise.all([
        this.getGasPrice(),
        this.getNonce(this.operatorAccount.address),
      ]);

      const { ptype, roundId, winnerNumbers, winnerCounts } = params;
      console.log(params);
      const tx = await this.lotteryFunContract.methods
        .finishRound(ptype, roundId, winnerNumbers, winnerCounts)
        .send({
          from: this.operatorAccount.address,
          nonce,
          gasPrice,
        });
      console.log({ tx });
    } catch (error) {
      console.error('Error finishRound:', error);
      throw error;
    }
  }
}
