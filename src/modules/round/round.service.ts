import { forwardRef, Inject, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Aggregate, ClientSession, Connection, PaginateModel } from 'mongoose';
import { roundConfig } from 'src/common/config/round.config';
import { PoolType } from 'src/common/enums/pool-type.enum';
import { ConfigService } from '../config/config.service';
import { JobSchedule } from '../job/job.schedule';
import { LogService } from '../log/log.service';
import { TicketService } from '../ticket/ticket.service';
import { Web3Service } from '../web3/web3.service';
import {
  ROUND_INFO_MODEL,
  RoundInfoDocument,
} from './schemas/round-info.schema';
import { ROUND_MODEL, RoundDocument } from './schemas/round.schema';

@Injectable()
export class RoundService {
  constructor(
    @InjectModel(ROUND_MODEL)
    private readonly roundModel: PaginateModel<RoundDocument>,
    @InjectModel(ROUND_INFO_MODEL)
    private readonly roundInfoModel: PaginateModel<RoundInfoDocument>,
    @Inject(forwardRef(() => TicketService))
    private readonly ticketService: TicketService,
    @Inject(forwardRef(() => JobSchedule))
    private readonly jobSchedule: JobSchedule,
    private readonly configService: ConfigService,
    private readonly web3Service: Web3Service,
    private readonly logService: LogService,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  bulkUpdateRounds(bulkUpdate: any[], session?: ClientSession) {
    return this.roundModel.bulkWrite(bulkUpdate, { session });
  }

  findOne(query: { [key: string]: any }): Promise<RoundDocument | null> {
    return this.roundModel.findOne(query);
  }

  findOneAndUpdate(
    query: { [key: string]: any },
    updateData: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.roundModel.findOneAndUpdate(query, updateData, {
      session,
    });
  }

  findOneAndUpdateWinningCounts(
    query: { [key: string]: any },
    update: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.roundModel.findOneAndUpdate(query, update, {
      session,
      upsert: true,
      returnDocument: 'after',
    });
  }

  getProcessingRoundResults(): Promise<Array<RoundDocument>> {
    return this.roundModel.aggregate([
      {
        $match: {
          is_public_winner: { $ne: true },
          finish_round_tx: null,
          $expr: { $lt: ['$tickets_count', '$tickets_total'] },
        },
      },
      { $limit: this.configService.MAX_ROUND },
    ]);
  }

  getAvailableRoundsToFinish(): Promise<Array<RoundDocument>> {
    return this.roundModel.aggregate([
      {
        $match: {
          is_public_winner: { $ne: true },
          finish_round_tx: null,
          $expr: { $eq: ['$tickets_count', '$tickets_total'] },
        },
      },
      { $limit: this.configService.MAX_ROUND },
    ]);
  }

  getPaginate(
    aggregate: Aggregate<any[]>,
    pageNumber: number,
    pageSize: number,
  ) {
    return this.roundModel.aggregatePaginate(aggregate, {
      page: pageNumber,
      limit: pageSize,
    });
  }

  async list(pool_type: PoolType, pageNumber: number, pageSize: number) {
    return this.getPaginate(
      this.roundModel.aggregate([
        {
          $match: {
            pool_type: Number(pool_type),
            // is_public_winner: true,
          },
        },
        {
          $sort: { round_id: -1 },
        },
      ]),
      pageNumber,
      pageSize,
    );
  }

  async calcRoundResults() {
    try {
      const processingRounds = await this.getProcessingRoundResults();

      if (!processingRounds.length) return;
      await Promise.allSettled(
        processingRounds.map((round) =>
          this.calcRoundResultByRound(round.pool_type, round.round_id),
        ),
      );
    } catch (error) {
      await this.logService.logError(error, 'calcRoundResults');
      throw error;
    }
  }

  async executeFinishRounds() {
    try {
      const finishedRounds = await this.getAvailableRoundsToFinish();

      if (!finishedRounds.length) return;
      await Promise.allSettled(
        finishedRounds.map((round) =>
          this.finishRound(round.pool_type, round.round_id),
        ),
      );
    } catch (error) {
      await this.logService.logError(error, 'executeFinishRounds');
      throw error;
    }
  }

  async calcRoundResultByRound(pool_type: PoolType, round_id: number) {
    try {
      const unCheckTickets = await this.ticketService.getUnCheckTicketsByRound(
        pool_type,
        round_id,
      );

      if (!unCheckTickets.length) return;

      await Promise.allSettled(
        unCheckTickets.map((ticket) =>
          this.processMatchTicketWinningCounts(
            ticket.ticket_id,
            pool_type,
            round_id,
          ),
        ),
      );
    } catch (error) {
      await this.logService.logError(error, 'calcRoundResultByRound');
      throw error;
    }
  }

  async processMatchTicketWinningCounts(
    ticket_id: number,
    pool_type: PoolType,
    round_id: number,
  ) {
    try {
      const ticket = await this.ticketService.findOne({ ticket_id });
      const round = await this.findOne({ round_id, pool_type });

      if (!ticket || !round) return;

      let winning_count = 0;
      const picked_numbers = ticket.picked_numbers;
      const winning_numbers = round.winning_numbers;

      for (let i = 0; i < winning_numbers.length; i++) {
        if (picked_numbers[i] === winning_numbers[i]) {
          winning_count++;
        } else {
          break;
        }
      }
      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        if (winning_count > 0) {
          await this.findOneAndUpdateWinningCounts(
            { _id: round._id },
            { $inc: { [`winning_counts.${winning_count - 1}`]: 1 } },
            session,
          );
        }

        await this.ticketService.findOneAndUpdate(
          { _id: ticket._id },
          { is_checked: true, winning_count },
          session,
        );

        await this.findOneAndUpdate(
          { _id: round._id },
          { $inc: { tickets_calc: 1 } },
          session,
        );
      });
    } catch (error) {
      await this.logService.logError(error, 'processMatchTicketWinningCounts');
      throw error;
    }
  }

  async syncWeb3Rounds(pType: PoolType) {
    if (pType === undefined) return;
    try {
      const roundInfo = await this.roundInfoModel.findOneAndUpdate(
        {
          pool_type: pType,
        },
        {
          $setOnInsert: {
            round_synced: 1,
          },
        },
        { upsert: true, returnDocument: 'after' },
      );

      const lastRoundIdSynced = roundInfo.round_synced;
      const currentRoundId = await this.web3Service.currentRoundId(pType);

      const end = Math.min(
        currentRoundId,
        lastRoundIdSynced + this.configService.MAX_ROUND_SYNC,
      );

      const { roundsResult, endRoundId } =
        await this.web3Service.getRoundsResultInRange(pType, {
          start: lastRoundIdSynced,
          end: end,
        });

      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        await this.roundInfoModel.updateOne(
          {
            _id: roundInfo._id,
          },
          { round_synced: endRoundId },
          { session },
        );
        if (!roundsResult?.length) {
          return;
        }
        await this.bulkUpdateRounds(
          roundsResult.map((round) => {
            return {
              updateOne: {
                filter: {
                  round_id: round.round_id,
                  pool_type: round.pool_type,
                },
                update: {
                  round_id: round.round_id,
                  random_used: round.random_used,
                  pool_balance: round.pool_balance,
                  winning_numbers: round.winning_numbers,
                  winning_counts: round.winning_counts,
                  pool_type: round.pool_type,
                  is_public_winner: round.is_public_winner,
                  tickets_total: round.tickets_total,
                },
                upsert: true,
              },
            };
          }),
          session,
        );
      });

      this.jobSchedule.calcRoundResultsJob();
    } catch (error) {
      this.logService.logError(error, 'syncWeb3Rounds');
      throw error;
    }
  }

  async finishRound(pool_type: PoolType, round_id: number) {
    try {
      const round = await this.findOne({ pool_type, round_id });
      if (!round) return;

      const txHash = await this.web3Service.finishRound({
        ptype: round.pool_type,
        winnerNumbers: round.winning_numbers,
        winnerCounts: round.winning_counts,
        roundId: round.round_id,
      });

      if (!txHash) return;

      const now = new Date();

      await this.findOneAndUpdate(
        {
          _id: round._id,
        },
        {
          is_public_winner: true,
          finish_round_tx: txHash,
          finished_at: now,
        },
      );
    } catch (error) {
      await this.logService.logError(error, 'finishRound');
      throw error;
    }
  }

  async upcoming() {
    return this.roundInfoModel
      .findOne()
      .sort({
        round_finish_at: 1,
      })
      .lean();
  }

  async excuteRandomNumberInRound(pool_type: PoolType) {
    if (pool_type === undefined) return;
    try {
      const tx = await this.web3Service.requestNumber(pool_type);
      const current_round_id = await this.web3Service.currentRoundId(pool_type);
      if (tx && current_round_id) {
        const now = new Date();
        const { durationMs } = roundConfig[pool_type];
        const finishTime = new Date(now.getTime() + durationMs);
        await this.roundInfoModel.findOneAndUpdate(
          {
            pool_type,
          },
          {
            round_start_at: now,
            round_finish_at: finishTime,
            current_round_id,
          },
          {},
        );
      }
    } catch (error) {
      await this.logService.logError(error, 'excuteGenerateNumberInRound');
      throw error;
    }
  }
}
