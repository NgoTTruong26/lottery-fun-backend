import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const TICKET_INFO_MODEL = 'ticket-infos';

@Schema(Options)
export class TicketInfo {
  @Prop({ default: 0, type: Number })
  ticket_synced: number;
}

export type TicketInfoDocument = HydratedDocument<TicketInfo>;
export const TicketInfoSchema = SchemaFactory.createForClass(TicketInfo);
