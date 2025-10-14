import { Document } from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const OPENED_PACK_MODEL = 'opened-packs';

@Schema(Options)
export class OpenedPack {
  @Prop({ required: true, type: String, index: true })
  address: string;

  @Prop({ default: 0, type: Number })
  commount_count: number;

  @Prop({ default: 0, type: Number })
  rare_count: number;

  @Prop({ default: 0, type: Number })
  opened_daily: number;

  @Prop({ default: 0, type: Number })
  opened_weekly: number;

  @Prop({ default: 0, type: Number })
  opened_monthly: number;

  @Prop({ default: 0, type: Number })
  nfts: number;

  @Prop({ default: 0, type: Number })
  block_number: number;

  @Prop({ default: null, type: String })
  transaction_hash: string;

  @Prop({ default: 0, type: Number })
  block_timestamp: number;
}

export type OpenedPackDocument = OpenedPack & Document;
export const OpenedPackSchema = SchemaFactory.createForClass(OpenedPack);
