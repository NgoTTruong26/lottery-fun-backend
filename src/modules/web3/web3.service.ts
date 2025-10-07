import { Injectable } from '@nestjs/common';
import { ethers } from 'ethers';
import { EIP1271_MAGIC_VALUE, ZERO_ADDRESS } from 'src/common/constants';
import { abi as LotteryFunContractABI } from 'src/common/contracts/LotteryFunContract.json';
import { abi as LotteryRandomContractABI } from 'src/common/contracts/LotteryRandom.json';
import { abi as WalletContractABI } from 'src/common/contracts/Wallet.json';
import { PoolType } from 'src/common/enums/pooly-type.enum';
import Web3 from 'web3';
import { ConfigService } from '../config/config.service';
import { IBonusReferral } from './interfaces/bonus-referral.interface';
import { IFinishRound } from './interfaces/finish-round.interface';
import { IGetRound, IParsedRound } from './interfaces/parsed-round.interface';
import {
  IGetTicket,
  IParsedTicket,
} from './interfaces/parsed-ticket.interface';
import { NonceManager } from '@ethersproject/experimental';
@Injectable()
export class Web3Service {
  private web3: Web3;
  private lotteryFunContract: ethers.Contract;
  private lotteryRandomContract: ethers.Contract;
  private operatorAccount: ethers.Wallet;
  private managedSigner: NonceManager;
  private provider: ethers.providers.JsonRpcProvider;
  private lotteryFunContractAddress: string;
  private lotteryRandomContractAddress: string;

  constructor(private configService: ConfigService) {
    this.web3 = new Web3(this.configService.RPC_URL);

    this.provider = new ethers.providers.JsonRpcProvider(
      this.configService.RPC_URL,
    );

    this.operatorAccount = new ethers.Wallet(
      this.configService.OPERATOR_PRIVATE_KEY,
      this.provider,
    );

    this.web3.eth.accounts.wallet.add(this.operatorAccount.privateKey);
    this.web3.eth.defaultAccount = this.operatorAccount.address;
    this.lotteryFunContractAddress = this.configService.CONTRACT_ADDRESS;
    // Nonce manager wraps your wallet
    this.managedSigner = new NonceManager(this.operatorAccount);

    this.lotteryFunContract = new ethers.Contract(
      this.lotteryFunContractAddress,
      LotteryFunContractABI,
      this.managedSigner,
    );

    this.lotteryRandomContractAddress =
      this.configService.CONTRACT_RANDOM_ADDRESS;

    this.lotteryRandomContract = new ethers.Contract(
      this.lotteryRandomContractAddress,
      LotteryRandomContractABI,
      this.managedSigner,
    );
  }

  async currentTicketId(): Promise<number> {
    try {
      const ticketID = await this.lotteryFunContract.ticketId();
      return Number(ticketID);
    } catch (error) {
      console.error('Error fetching current ticket ID:', error);
      throw error;
    }
  }

  async currentRoundId(pType: PoolType): Promise<number> {
    try {
      const roundId = await this.lotteryFunContract.rounds(pType);
      return Number(roundId);
    } catch (error) {
      console.error('Error fetching current round Id:', error);
      throw error;
    }
  }

  async getTotalTicketsByRound(
    pType: PoolType,
    round_id: number,
  ): Promise<number> {
    try {
      const ticketsTotal = await this.lotteryFunContract.ticketCounts(
        pType,
        round_id,
      );
      return Number(ticketsTotal);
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
        const ticket = (await this.lotteryFunContract.getTicket(
          ticketId,
        )) as IParsedTicket;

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
        const round = (await this.lotteryFunContract.getRoundResult(
          pType,
          roundId,
        )) as IParsedRound;

        if (Number(round._randomUsed) !== 0) {
          const ticketsTotals = await this.getTotalTicketsByRound(
            pType,
            roundId,
          );
          roundsResult.push({
            round_id: roundId,
            random_used: round._randomUsed,
            pool_balance: Number(round._poolBalance),
            winning_numbers: round._winningNumbers.map((n) => Number(n)),
            winning_counts: round._winningCounts.map((n) => Number(n)),
            pool_type: pType,
            is_public_winner: round.isPublicWinner,
            tickets_total: ticketsTotals,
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
      const { ptype, roundId, winnerNumbers, winnerCounts } = params;
      const tx = await this.lotteryFunContract.finishRound(
        ptype,
        roundId,
        winnerNumbers,
        winnerCounts,
      );
      const receipt = await tx.wait();
      return receipt.transactionHash;
    } catch (error) {
      console.error('Error finishRound:', error);
      throw error;
    }
  }

  async bonusReferral(params: IBonusReferral) {
    try {
      const { isCommon, address } = params;
      const tx = await this.lotteryFunContract.bonusReferral(isCommon, address);
      const receipt = await tx.wait();
      return receipt.transactionHash;
    } catch (error) {
      console.error('Error bonusReferral:', error);
      throw error;
    }
  }

  async requestNumber(pType: PoolType) {
    try {
      await this.lotteryRandomContract.requestNumber(pType);
    } catch (error) {
      console.error('Error requestNumber:', error);
      throw error;
    }
  }

  async verifyMessage(
    message: string,
    signature: string,
    address: string,
  ): Promise<boolean> {
    const provider = new ethers.providers.JsonRpcProvider(
      this.configService.RPC_URL,
    );

    const walletContract = new ethers.Contract(
      address,
      WalletContractABI,
      provider,
    );
    const messageHash = ethers.utils.hashMessage(message);
    try {
      const result = await walletContract.isValidSignature(
        messageHash,
        signature,
      );
      // EIP-1271 magic value means valid
      return result.toLowerCase() === EIP1271_MAGIC_VALUE;
    } catch (err) {
      console.error('Verification error:', err);
      return false;
    }
  }
}
