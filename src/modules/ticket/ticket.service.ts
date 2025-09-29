import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { TICKET_MODEL, TicketDocument } from './schemas/ticket.schema';
import { ClientSession, Connection, PaginateModel } from 'mongoose';
import {
  TICKET_INFO_MODEL,
  TicketInfoDocument,
} from './schemas/ticket-info.schema';
import { LogService } from '../log/log.service';
import { Web3Service } from '../web3/web3.service';
import { ConfigService } from '../config/config.service';

@Injectable()
export class TicketService {
  constructor(
    @InjectModel(TICKET_MODEL)
    private readonly ticketModel: PaginateModel<TicketDocument>,
    @InjectModel(TICKET_INFO_MODEL)
    private readonly ticketInfoModel: PaginateModel<TicketInfoDocument>,

    private readonly configService: ConfigService,
    private readonly web3Service: Web3Service,
    private readonly logService: LogService,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  bulkUpdateTickets(bulkUpdate: any[], session?: ClientSession) {
    return this.ticketModel.bulkWrite(bulkUpdate, { session });
  }

  async syncWeb3TicketInfos() {
    try {
    } catch (error) {}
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
      console.log({ tickets });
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
                  round: ticket.round,
                  pool_type: ticket.pool_type,
                  picked_numbers: ticket.picked_numbers,
                  is_claimed: ticket.is_claimed,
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
}
