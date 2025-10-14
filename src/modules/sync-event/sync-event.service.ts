import { Injectable } from '@nestjs/common';
import Web3 from 'web3';
import { ConfigService } from '../config/config.service';
import { abi as LotteryFunContractABI } from 'src/common/contracts/LotteryFunContract.json';
import { ContractService } from '../contract/contract.service';
import { EVENTS_CONTRACT } from 'src/common/enums/events.enum';
import { OpenedPackService } from '../opened-pack/opened-pack.service';
import { TicketService } from '../ticket/ticket.service';

@Injectable()
export class SyncEventService {
  private contract: any;
  private isSynchronizing = false;
  private web3: Web3;

  constructor(
    private readonly configService: ConfigService,
    private readonly openedPackService: OpenedPackService,
    private readonly ticketService: TicketService,

    private readonly contractService: ContractService,
  ) {
    this.web3 = new Web3(this.configService.RPC_URL);
    const contractAddress = this.configService.CONTRACT_ADDRESS;

    this.contract = new this.web3.eth.Contract(
      LotteryFunContractABI,
      contractAddress,
    );
  }

  async startSyncCrawlEvent() {
    if (this.isSynchronizing) {
      return;
    }

    this.isSynchronizing = true;

    try {
      const currentBlock = await this.getConfirmedBlockNumber();
      const contract = await this.contractService.firstOrCreate();

      const lastBlockSynchronized = contract.block_synced + 1;

      const endBlock = Math.min(currentBlock, lastBlockSynchronized + 1000);
      await this.synchronize(lastBlockSynchronized, endBlock);

      await this.contractService.updateBlockSynced(
        contract._id.toString(),
        endBlock,
      );
    } catch (error) {
      console.error('Error during synchronization:', error);
    } finally {
      this.isSynchronizing = false;
    }
  }

  private async synchronize(startBlock: number, endBlock: number) {
    if (startBlock > endBlock) {
      return;
    }
    try {
      const events = await this.contract.getPastEvents('allEvents', {
        fromBlock: startBlock,
        toBlock: endBlock,
      });

      if (events) {
        await this.processEvents(events);
      }
    } catch (error) {
      console.error('Error fetching events:', error);
    }
  }

  private eventHandlers = {
    [EVENTS_CONTRACT.PACK_OPENED]: this.upsertOpenedPack.bind(this),
    [EVENTS_CONTRACT.REWARD_CLAIMED]: this.handleClaimRewardEvent.bind(this),
  };

  private async processEvents(events: any[]) {
    const bulkOperations = {
      openedPacksBuffer: [],
      claimRewardBuffer: [],
    };
    const sortedEvents = events.sort(
      (a, b) => Number(a.blockNumber) - Number(b.blockNumber),
    );
    const eventPromises = sortedEvents.map(async (event) => {
      try {
        const block = await this.web3.eth.getBlock(event.blockNumber);
        event.blockTimeStamp = block.timestamp;
        const baseHistory = {
          transaction_hash: event.transactionHash,
          block_number: Number(event.blockNumber),
          block_timestamp: Number(event.blockTimeStamp),
          event_name: event.event,
          log_index: Number(event.logIndex),
          contract_address: event.address,
        };

        const handler = this.eventHandlers[event.event];

        if (handler) {
          await handler(event, baseHistory, bulkOperations);
        }
      } catch (error) {
        console.error(`Error processing event ${event.id}:`, error);
      }
    });

    await Promise.all(eventPromises);

    if (bulkOperations.openedPacksBuffer.length) {
      await this.openedPackService.bulkUpdateOpenedPacks(
        bulkOperations.openedPacksBuffer,
      );
    }

    if (bulkOperations.claimRewardBuffer.length) {
      await this.ticketService.bulkUpdateTickets(
        bulkOperations.claimRewardBuffer,
      );
    }
  }

  private async getConfirmedBlockNumber(): Promise<number> {
    try {
      const blockNumber = Number(await this.web3.eth.getBlockNumber());
      return blockNumber;
    } catch (error) {
      console.error('Error fetching current block number:', error);
      throw error;
    }
  }

  private async upsertOpenedPack(event, baseHistory, bulkOperations) {
    const { block_number, transaction_hash, block_timestamp } = baseHistory;
    const {
      user,
      commonCount,
      rareCount,
      openedDaily,
      openedWeekly,
      openedMonthly,
      nfts,
    } = event.returnValues;

    bulkOperations.openedPacksBuffer.push({
      updateOne: {
        filter: {
          transaction_hash,
          block_number: Number(block_number),
        },
        update: {
          $set: {
            address: user,
            commount_count: Number(commonCount),
            rare_count: Number(rareCount),
            opened_daily: Number(openedDaily),
            opened_weekly: Number(openedWeekly),
            opened_monthly: Number(openedMonthly),
            nfts: Number(nfts),
            block_timestamp: Number(block_timestamp),
          },
        },
        upsert: true,
      },
    });

    return {
      ...baseHistory,
    };
  }

  private async handleClaimRewardEvent(event, baseHistory, bulkOperations) {
    const { ticketId, reward, matched } = event.returnValues;

    bulkOperations.claimRewardBuffer.push({
      updateOne: {
        filter: {
          ticket_id: Number(ticketId),
        },
        update: {
          $set: {
            rewarded_amount: Number(reward),
            is_claimed: true,
          },
        },
        upsert: true,
      },
    });

    return {
      ...baseHistory,
    };
  }
}
