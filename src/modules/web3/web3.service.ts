import { Injectable } from '@nestjs/common';
import { ethers } from 'ethers';
import { EIP1271_MAGIC_VALUE, ZERO_ADDRESS } from 'src/common/constants';
import { abi as LotteryFunContractABI } from 'src/common/contracts/LotteryFunContract.json';
import { abi as LotteryRandomContractABI } from 'src/common/contracts/LotteryRandom.json';
import { abi as WalletContractABI } from 'src/common/contracts/Wallet.json';
import { PoolType } from 'src/common/enums/pool-type.enum';
import Web3, { Contract } from 'web3';
import { ConfigService } from '../config/config.service';
import { IBonusReferral } from './interfaces/bonus-referral.interface';
import { IFinishRound } from './interfaces/finish-round.interface';
import { IGetRound, IParsedRound } from './interfaces/parsed-round.interface';
import {
  IGetTicket,
  IParsedTicket,
} from './interfaces/parsed-ticket.interface';
import { IGetSignatureForAddress } from './interfaces/get-signature-for-address.interface';
@Injectable()
export class Web3Service {
  private web3: Web3;
  private lotteryFunContract: Contract<typeof LotteryFunContractABI>;
  private lotteryRandomContract: Contract<typeof LotteryRandomContractABI>;

  private operatorLotteryAccount: ethers.Wallet;
  private operatorRandomAccount: ethers.Wallet;
  private provider: ethers.providers.JsonRpcProvider;
  private lotteryFunContractAddress: string;
  private lotteryRandomContractAddress: string;
  private nextNonce: number | null = null;

  constructor(private configService: ConfigService) {
    this.web3 = new Web3(this.configService.RPC_URL);

    this.provider = new ethers.providers.JsonRpcProvider(
      this.configService.RPC_URL,
    );

    this.operatorLotteryAccount = new ethers.Wallet(
      this.configService.OPERATOR_LOTTERY_PRIVATE_KEY,
      this.provider,
    );

    this.operatorRandomAccount = new ethers.Wallet(
      this.configService.OPERATOR_RANDOM_PRIVATE_KEY,
      this.provider,
    );

    this.web3.eth.accounts.wallet.add(this.operatorLotteryAccount.privateKey);
    this.web3.eth.accounts.wallet.add(this.operatorRandomAccount.privateKey);

    this.web3.eth.defaultAccount = this.operatorLotteryAccount.address;

    // Lottery fun contract
    this.lotteryFunContractAddress = this.configService.CONTRACT_ADDRESS;
    this.lotteryFunContract = new this.web3.eth.Contract(
      LotteryFunContractABI,
      this.lotteryFunContractAddress,
    );

    // Lottery random contract
    this.lotteryRandomContractAddress =
      this.configService.CONTRACT_RANDOM_ADDRESS;
    this.lotteryRandomContract = new this.web3.eth.Contract(
      LotteryRandomContractABI,
      this.lotteryRandomContractAddress,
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

  private async getNextNonce(address: string): Promise<number> {
    if (this.nextNonce === null) {
      this.nextNonce = Number(
        await this.web3.eth.getTransactionCount(address, 'pending'),
      );
    }
    const nonce = this.nextNonce;
    this.nextNonce += 1;
    return nonce;
  }

  async currentTicketId(): Promise<number> {
    try {
      const ticketId = await this.lotteryFunContract.methods.ticketId().call();
      return Number(ticketId);
    } catch (error) {
      console.error('Error fetching current ticket Id:', error);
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

  async getTotalTicketsByRound(
    pType: PoolType,
    round_id: number,
  ): Promise<number> {
    try {
      const ticketsTotal = await this.lotteryFunContract.methods
        .ticketCounts(pType, round_id)
        .call();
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
            buy_time: Number(ticket.buyTime),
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
      const [gasPrice, nonce] = await Promise.all([
        this.getGasPrice(),
        this.getNextNonce(this.operatorLotteryAccount.address),
      ]);
      const tx = await this.lotteryFunContract.methods
        .finishRound(ptype, roundId, winnerNumbers, winnerCounts)
        .send({
          from: this.operatorLotteryAccount.address,
          nonce: `0x${Number(nonce).toString(16)}`,
          gasPrice,
        });
      return tx.transactionHash;
    } catch (error) {
      console.error(
        `Error finishRound: ${params.roundId} ${params.ptype}`,
        error,
      );
      throw error;
    }
  }

  async bonusReferral(params: IBonusReferral) {
    try {
      const { referralType, address } = params;
      const [gasPrice, nonce] = await Promise.all([
        this.getGasPrice(),
        this.getNextNonce(this.operatorLotteryAccount.address),
      ]);
      const tx = await this.lotteryFunContract.methods
        .bonusReferral(referralType, address)
        .send({
          from: this.operatorLotteryAccount.address,
          nonce: `0x${Number(nonce).toString(16)}`,
          gasPrice,
        });
      return tx.transactionHash;
    } catch (error) {
      console.error('Error bonusReferral:', error);
      throw error;
    }
  }

  async requestNumber(pType: PoolType) {
    try {
      const [gasPrice, nonce] = await Promise.all([
        this.getGasPrice(),
        this.getNextNonce(this.operatorRandomAccount.address),
      ]);

      const tx = await this.lotteryRandomContract.methods
        .requestNumber(pType)
        .send({
          from: this.operatorRandomAccount.address,
          nonce: `0x${Number(nonce).toString(16)}`,
          gasPrice,
        });
      return tx.transactionHash;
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

  async getConfirmedBlockNumber(): Promise<number> {
    try {
      const blockNumber = Number(await this.web3.eth.getBlockNumber());
      return blockNumber;
    } catch (error) {
      throw error;
    }
  }

  async getFinalizedSignaturesForAddress(
    address: string,
    params: IGetSignatureForAddress,
  ) {
    const history: Array<any> = [];
    const { startBlock, endBlock } = params;

    if (startBlock > endBlock) return;

    for (let bn = startBlock; bn <= endBlock; bn++) {
      const block = await this.web3.eth.getBlock(bn, true);
      if (!block.transactions) continue;
      for (const tx of block.transactions) {
        if (
          typeof tx !== 'string' &&
          tx.to?.toLowerCase() === address.toLowerCase()
        ) {
          const receipt = await this.provider.getTransactionReceipt(tx.hash);
          history.push({
            ...tx,
            status: receipt?.status,
          });
        }
      }
    }

    return history;
  }
}
