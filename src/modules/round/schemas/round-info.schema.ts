import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';
import { PoolType } from 'src/common/enums/pooly-type.enum';

export const ROUND_INFO_MODEL = 'round-infos';

@Schema(Options)
export class RoundInfo {
  @Prop({ default: 1, type: Number })
  round_synced: number;

  @Prop({ required: true, enum: PoolType })
  pool_type: PoolType;
}

export type RoundInfoDocument = HydratedDocument<RoundInfo>;
export const RoundInfoSchema = SchemaFactory.createForClass(RoundInfo);
