import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';
import { PoolType } from 'src/common/enums/pool-type.enum';

export const ROUND_MODEL = 'rounds';

@Schema(Options)
export class Round {
  @Prop({ default: null, type: Number })
  round_id: number;

  @Prop({ required: true, type: String })
  random_used: string;

  @Prop({ default: null, type: Number })
  pool_balance: number;

  @Prop({ default: null, type: [Number] })
  winning_numbers: number[];

  @Prop({ default: null, type: [Number] })
  winning_counts: number[];

  @Prop({ default: false, type: Boolean })
  is_public_winner: boolean;

  @Prop({ required: true, enum: PoolType })
  pool_type: PoolType;

  @Prop({ default: null, type: String })
  finish_round_tx: string;

  @Prop({ default: null, type: Date })
  finished_at: Date;

  @Prop({ default: null, type: Number }) // total tickets in round
  tickets_total: number;

  @Prop({ default: 0, type: Number }) // tickets count calced in current
  tickets_count: number;
}

export type RoundDocument = HydratedDocument<Round>;
export const RoundSchema = SchemaFactory.createForClass(Round);
