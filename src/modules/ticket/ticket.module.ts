import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule } from '../config/config.module';
import { LogModule } from '../log/log.module';
import { Web3Module } from '../web3/web3.module';
import {
  TICKET_INFO_MODEL,
  TicketInfoSchema,
} from './schemas/ticket-info.schema';
import { TICKET_MODEL, TicketSchema } from './schemas/ticket.schema';
import { TicketController } from './ticket.controller';
import { TicketService } from './ticket.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: TICKET_INFO_MODEL, schema: TicketInfoSchema },
      { name: TICKET_MODEL, schema: TicketSchema },
    ]),
    forwardRef(() => Web3Module),
    ConfigModule,
    LogModule,
  ],
  controllers: [TicketController],
  providers: [TicketService],
  exports: [TicketService],
})
export class TicketModule {}
