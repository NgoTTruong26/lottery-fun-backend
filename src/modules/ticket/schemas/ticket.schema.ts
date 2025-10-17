import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const TICKET_MODEL = 'tickets';

@Schema(Options)
export class Ticket {
  @Prop({ default: null, type: Number })
  ticket_id: number;

  @Prop({ required: true, type: String })
  address: string;

  @Prop({ default: null, type: Number })
  round_id: number;

  @Prop({ default: null, type: Number, index: true })
  pool_type: number;

  @Prop({ default: 0, type: Number })
  reward_amount: number;

  @Prop({ default: 0, type: Number })
  reward_ticket: number;

  @Prop({ default: 0, type: Number })
  reward_common_pack: number;

  @Prop({ default: 0, type: Number })
  reward_rare_pack: number;

  @Prop({ default: 0, type: Number })
  rewarded_amount: number;

  @Prop({ default: 0, type: Number })
  winning_count: number;

  @Prop({ default: [0, 0, 0, 0, 0], type: [Number] })
  picked_numbers: number[];

  @Prop({ default: false, type: Boolean })
  is_claimed: boolean;

  @Prop({ default: false, type: Boolean })
  is_checked: boolean;

  @Prop({ default: false, type: Boolean })
  is_calc_reward: boolean;

  @Prop({ default: null, type: Number })
  buy_time: number;
}

export type TicketDocument = HydratedDocument<Ticket>;
export const TicketSchema = SchemaFactory.createForClass(Ticket);
