import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Aggregate, ClientSession, Connection, PaginateModel } from 'mongoose';
import { PoolType } from 'src/common/enums/pool-type.enum';
import { ConfigService } from '../config/config.service';
import { LogService } from '../log/log.service';
import { CreatedTicketsListDto } from '../user/dto/created-tickets-list.dto';
import { Web3Service } from '../web3/web3.service';
import {
  TICKET_INFO_MODEL,
  TicketInfoDocument,
} from './schemas/ticket-info.schema';
import { TICKET_MODEL, TicketDocument } from './schemas/ticket.schema';

@Injectable()
export class TicketService {
  constructor(
    @InjectModel(TICKET_MODEL)
    private readonly ticketModel: PaginateModel<TicketDocument>,
    @InjectModel(TICKET_INFO_MODEL)
    private readonly ticketInfoModel: PaginateModel<TicketInfoDocument>,

    private readonly configService: ConfigService,
    private readonly logService: LogService,
    private readonly web3Service: Web3Service,

    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  bulkUpdateTickets(bulkUpdate: any[], session?: ClientSession) {
    return this.ticketModel.bulkWrite(bulkUpdate, { session });
  }

  getUnCalcRewardTickets() {
    return this.ticketModel.aggregate([
      { $match: { is_calc_reward: false, is_checked: true } },
      {
        $lookup: {
          from: 'rounds',
          localField: 'round_id',
          foreignField: 'round_id',
          as: 'round',
        },
      },
      { $unwind: '$round' },
      {
        $match: {
          'round.finish_time': { $gt: 0 },
          $expr: { $eq: ['$round.pool_type', '$pool_type'] },
        },
      },

      { $limit: this.configService.MAX_TICKET },
    ]);
  }

  getUnsettledTickets() {
    return this.ticketModel.aggregate([
      {
        $match: { is_checked: false, is_calc_reward: false },
      },
      {
        $lookup: {
          from: 'rounds',
          localField: 'round_id',
          foreignField: 'round_id',
          as: 'round',
        },
      },
      { $unwind: '$round' },
      {
        $match: {
          'round.finish_time': { $gt: 0 },
          $expr: { $eq: ['$round.pool_type', '$pool_type'] },
        },
      },

      { $limit: this.configService.MAX_TICKET },
    ]);
  }

  findOne(query: { [key: string]: any }): Promise<TicketDocument | null> {
    return this.ticketModel.findOne(query);
  }

  findOneAndUpdate(
    query: { [key: string]: any },
    updateData: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.ticketModel.findOneAndUpdate(query, updateData, {
      session,
    });
  }

  getPaginate(
    aggregate: Aggregate<any[]>,
    pageNumber: number,
    pageSize: number,
  ) {
    return this.ticketModel.aggregatePaginate(aggregate, {
      page: pageNumber,
      limit: pageSize,
    });
  }

  getRecentTickets(pageNumber: number, pageSize: number) {
    return this.getPaginate(
      this.ticketModel.aggregate([
        {
          $project: {
            _id: 1,
            buy_time: 1,
            type: { $literal: 'ticket' },
            address: 1,
            extra: {
              pool_type: '$pool_type',
            },
          },
        },
        {
          $unionWith: {
            coll: 'opened-packs',
            pipeline: [
              {
                $project: {
                  _id: 1,
                  buy_time: 1,
                  type: { $literal: 'ticket' },
                  extra: {
                    referral_type: 'referral_type',
                  },
                },
              },
            ],
          },
        },
        {
          $sort: { buy_time: -1 },
        },
        {
          $lookup: {
            from: 'users',
            localField: 'address',
            foreignField: 'address',
            as: 'user',
            pipeline: [
              {
                $project: {
                  _id: 0,
                  username: 1,
                },
              },
            ],
          },
        },
        { $unwind: '$user' },
      ]),
      pageNumber,
      pageSize,
    );
  }

  getUnCheckTicketsByRound(
    pool_type: PoolType,
    round_id: number,
  ): Promise<Array<TicketDocument>> {
    return this.ticketModel.aggregate([
      { $match: { is_checked: false, pool_type, round_id } },
      { $limit: this.configService.MAX_TICKET },
    ]);
  }

  getRewardTicket(
    pool_type: PoolType,
    winningCountUser: number,
    winningCounts: number[],
    poolBalance: number,
  ) {
    let reward = 0;
    if (winningCountUser === 1) {
      reward = 1;
    } else if (winningCountUser === 2) {
      if (pool_type === PoolType.WEEK) {
        reward = 2;
      } else {
        reward = 1;
      }
    } else if (winningCountUser === 3) {
      reward = (poolBalance * 15) / 100 / winningCounts[2]; // 15% of pool
    } else if (winningCountUser === 4) {
      reward = (poolBalance * 35) / 100 / winningCounts[3]; // 35% of pool
    } else if (winningCountUser === 5) {
      reward = (poolBalance * 50) / 100 / winningCounts[4]; // 50% of pool
    }
    return reward;
  }

  async getRewardSummaryByAddress(address: string) {
    try {
      const [result] = await this.ticketModel.aggregate([
        {
          $match: { address },
        },
        {
          $group: {
            _id: null,
            total_reward: { $sum: '$reward_amount' },
            total_reward_claimed: {
              $sum: {
                $cond: [{ $eq: ['$is_claimed', true] }, '$reward_amount', 0],
              },
            },
          },
        },
        {
          $project: {
            _id: 0,
            total_reward: 1,
            total_reward_claimed: 1,
          },
        },
      ]);

      return result || { total_reward: 0, total_reward_claimed: 0 };
    } catch (error) {
      console.log(error);
    }
  }

  async getCreatedTickets(
    address: string,
    createdTicketsListDto: CreatedTicketsListDto,
  ) {
    try {
      const {
        pool_type,
        pageNumber,
        pageSize,
        has_winner,
        start_date,
        end_date,
      } = createdTicketsListDto;

      const matchQuery: any = {
        address,
        pool_type: Number(pool_type),
      };
      if (has_winner === true) {
        matchQuery.winning_count = { $gt: 0 };
      } else if (has_winner === false) {
        matchQuery.winning_count = 0;
      }

      if (start_date || end_date) {
        matchQuery.buy_time = {};
        if (start_date)
          matchQuery.buy_time.$gte = Math.floor(
            new Date(start_date).getTime() / 1000,
          );
        if (end_date)
          matchQuery.buy_time.$lte = Math.floor(
            new Date(end_date).getTime() / 1000,
          );
      }

      return this.getPaginate(
        this.ticketModel.aggregate([
          {
            $match: matchQuery,
          },
          {
            $lookup: {
              from: 'rounds',
              localField: 'round_id',
              foreignField: 'round_id',
              as: 'round',
            },
          },
          { $unwind: '$round' },
          {
            $match: {
              'round.finish_time': { $gt: 0 },
              'round.pool_type': Number(pool_type),
            },
          },
          {
            $sort: {
              'round.finish_time': -1,
            },
          },
        ]),
        Number(pageNumber),
        Number(pageSize),
      );
    } catch (error) {
      console.log(error);
    }
  }

  async processRewardTickets() {
    try {
      const tickets = await this.getUnCalcRewardTickets();
      if (!tickets.length) return;

      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        await this.bulkUpdateTickets(
          tickets.map((ticket) => {
            let updateQuery: any = {
              is_calc_reward: true,
            };
            const reward = this.getRewardTicket(
              ticket.pool_type,
              ticket.winning_count,
              ticket.round.winning_counts,
              ticket.round.pool_balance,
            );

            if (ticket.winning_count === 1) {
              updateQuery.reward_ticket = reward;
            } else if (ticket.winning_count === 2) {
              if (ticket.pool_type === PoolType.MONTH) {
                updateQuery.reward_rare_pack = reward;
              } else {
                updateQuery.reward_common_pack = reward;
              }
            } else {
              updateQuery.reward_amount = reward;
            }

            return {
              updateOne: {
                filter: {
                  _id: ticket._id,
                },
                update: updateQuery,
              },
            };
          }),
          session,
        );
      });
    } catch (error) {
      this.logService.logError(error, 'processRewardTickets');
      throw error;
    }
  }

  async syncWeb3Tickets() {
    try {
      const ticketInfo = await this.ticketInfoModel.findOneAndUpdate(
        {},
        {
          $setOnInsert: {
            ticket_synced: 1,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      const lastTicketIdSynced = ticketInfo.ticket_synced;
      const currentTicketId = await this.web3Service.currentTicketId();

      const endTicketId = Math.min(
        currentTicketId,
        lastTicketIdSynced + this.configService.MAX_TICKET_SYNC,
      );

      const tickets = await this.web3Service.getTicketsInRange({
        start: lastTicketIdSynced,
        end: endTicketId,
      });
      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        await this.ticketInfoModel.updateOne(
          { _id: ticketInfo._id },
          { ticket_synced: endTicketId },
          { session },
        );
        if (!tickets?.length) {
          return;
        }
        await this.bulkUpdateTickets(
          tickets.map((ticket) => {
            return {
              updateOne: {
                filter: {
                  ticket_id: ticket.ticket_id,
                  address: ticket.address,
                },
                update: {
                  $setOnInsert: {
                    ticket_id: ticket.ticket_id,
                    address: ticket.address,
                    round_id: ticket.round_id,
                    pool_type: ticket.pool_type,
                    picked_numbers: ticket.picked_numbers,
                    is_claimed: ticket.is_claimed,
                    buy_time: ticket.buy_time,
                  },
                },
                upsert: true,
              },
            };
          }),
          session,
        );
      });
    } catch (error) {
      this.logService.logError(error, 'syncWeb3Tickets');
      throw error;
    }
  }

  async leaderboard(pool_type: PoolType, pageNumber: number, pageSize: number) {
    return this.getPaginate(
      this.ticketModel.aggregate([
        {
          $match: {
            pool_type: Number(pool_type),
            winning_count: { $gt: 0 },
          },
        },
        {
          $group: {
            _id: '$address',
            total_reward: { $sum: '$reward_amount' },
            total_ticket: { $sum: '$reward_ticket' },
            total_common_pack: { $sum: '$reward_common_pack' },
            total_rare_pack: { $sum: '$reward_rare_pack' },
            total_wins: { $sum: 1 },
          },
        },
        {
          $sort: { total_reward: -1, total_wins: -1 },
        },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: 'address',
            as: 'user',
          },
        },
        // {
        //   $unwind: {
        //     path: '$user',
        //     preserveNullAndEmptyArrays: true, // optional: if user may not exist
        //   },
        // },
        {
          $unwind: '$user',
        },
        {
          $project: {
            _id: 0,
            address: '$_id',
            total_reward: 1,
            total_wins: 1,
            total_ticket: 1,
            total_common_pack: 1,
            total_rare_pack: 1,
            username: '$user.username',
          },
        },
      ]),
      pageNumber,
      pageSize,
    );
  }

  async getActiveTickets(
    address: string,
    pool_type: PoolType,
    round_id: number,
    pageNumber: number,
    pageSize: number,
  ) {
    return this.getPaginate(
      this.ticketModel.aggregate([
        {
          $match: { pool_type, address, round_id },
        },
      ]),
      pageNumber,
      pageSize,
    );
  }

  async syncTicketsAfterRoundFinish() {
    try {
      const tickets = await this.getUnsettledTickets();
      if (!tickets.length) return;

      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        await this.bulkUpdateTickets(
          tickets.map((ticket) => {
            let winning_count = 0;
            const picked_numbers = ticket.picked_numbers;
            const winning_numbers = ticket.round.winning_numbers;
            for (let i = 0; i < winning_numbers.length; i++) {
              if (picked_numbers[i] === winning_numbers[i]) {
                winning_count++;
              } else {
                break;
              }
            }

            let updateQuery: any = {
              winning_count,
              is_checked: true,
              is_calc_reward: true,
            };
            const reward = this.getRewardTicket(
              ticket.pool_type,
              winning_count,
              ticket.round.winning_counts,
              ticket.round.pool_balance,
            );
            if (winning_count === 1) {
              updateQuery.reward_ticket = reward;
            } else if (winning_count === 2) {
              if (ticket.pool_type === PoolType.MONTH) {
                updateQuery.reward_rare_pack = reward;
              } else {
                updateQuery.reward_common_pack = reward;
              }
            } else {
              updateQuery.reward_amount = reward;
            }

            return {
              updateOne: {
                filter: {
                  _id: ticket._id,
                },
                update: updateQuery,
              },
            };
          }),
          session,
        );
      });
    } catch (error) {
      this.logService.logError(error, 'syncTicketsAfterRoundFinish');
      throw error;
    }
  }

  countTicketsByRound(pool_type: PoolType, round_id: number) {
    return this.ticketModel.countDocuments({ pool_type, round_id });
  }
}
