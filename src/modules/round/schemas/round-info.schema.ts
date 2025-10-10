import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';
import { PoolType } from 'src/common/enums/pool-type.enum';

export const ROUND_INFO_MODEL = 'round-infos';

@Schema(Options)
export class RoundInfo {
  @Prop({ default: 1, type: Number })
  round_synced: number;

  @Prop({ required: true, enum: PoolType })
  pool_type: PoolType;

  @Prop({ default: null, type: String })
  request_random_number_tx: string;

  @Prop({ default: null, type: Date })
  round_start_at: Date;

  @Prop({ default: null, type: Date })
  round_finish_at: Date;
}

export type RoundInfoDocument = HydratedDocument<RoundInfo>;
export const RoundInfoSchema = SchemaFactory.createForClass(RoundInfo);
