import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { TICKET_MODEL, TicketDocument } from './schemas/ticket.schema';
import { Aggregate, ClientSession, Connection, PaginateModel } from 'mongoose';
import {
  TICKET_INFO_MODEL,
  TicketInfoDocument,
} from './schemas/ticket-info.schema';
import { LogService } from '../log/log.service';
import { Web3Service } from '../web3/web3.service';
import { ConfigService } from '../config/config.service';
import { PoolType } from 'src/common/enums/pool-type.enum';
import { RoundService } from '../round/round.service';
import { CreatedTicketsListDto } from '../user/dto/created-tickets-list.dto';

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
      { $match: { 'round.is_public_winner': false } },
      { $unwind: '$round' },
      {
        $match: {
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
        matchQuery.createdAt = {};
        if (start_date) matchQuery.createdAt.$gte = new Date(start_date);
        if (end_date) matchQuery.createdAt.$lte = new Date(end_date);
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
              'round.is_public_winner': true,
              'round.pool_type': Number(pool_type),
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

  getUnCheckTicketsByRound(
    pool_type: PoolType,
    round_id: number,
  ): Promise<Array<TicketDocument>> {
    return this.ticketModel.aggregate([
      { $match: { is_checked: false, pool_type, round_id } },
      { $limit: this.configService.MAX_TICKET },
    ]);
  }

  async processRewardTickets() {
    try {
      const tickets = await this.getUnCalcRewardTickets();
      if (!tickets.length) return;

      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        await this.bulkUpdateTickets(
          tickets.map((ticket) => {
            const reward = this.getRewardAmount(
              ticket.winning_count,
              ticket.round.winning_counts,
              ticket.round.pool_balance,
            );
            return {
              updateOne: {
                filter: {
                  _id: ticket._id,
                },
                update: {
                  is_calc_reward: true,
                  reward_amount: reward,
                },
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

  getRewardAmount(
    winningCountUser: number,
    winningCounts: number[],
    poolBalance: number,
  ) {
    let reward = 0;
    if (winningCountUser === 3) {
      reward = (poolBalance * 15) / 100 / winningCounts[2]; // 15% of pool
    } else if (winningCountUser === 4) {
      reward = (poolBalance * 35) / 100 / winningCounts[3]; // 35% of pool
    } else if (winningCountUser === 5) {
      reward = (poolBalance * 50) / 100 / winningCounts[4]; // 50% of pool
    }
    return reward;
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
                  ticket_id: ticket.id,
                  address: ticket.address,
                  round_id: ticket.round_id,
                  pool_type: ticket.pool_type,
                  picked_numbers: ticket.picked_numbers,
                  is_claimed: ticket.is_claimed,
                  buy_time: ticket.buy_time,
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
            total_wins: { $sum: 1 },
          },
        },
        {
          $sort: { total_reward: -1 },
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
    pageNumber: number,
    pageSize: number,
  ) {
    return this.getPaginate(
      this.ticketModel.aggregate([
        {
          $match: { pool_type, address },
        },
        {
          $lookup: {
            from: 'round-infos',
            localField: 'round_id',
            foreignField: 'current_round_id',
            as: 'round-info',
          },
        },
        { $unwind: '$round-info' },
        {
          $match: {
            $expr: { $eq: ['$round-info.pool_type', '$pool_type'] },
          },
        },
      ]),
      pageNumber,
      pageSize,
    );
  }
}
