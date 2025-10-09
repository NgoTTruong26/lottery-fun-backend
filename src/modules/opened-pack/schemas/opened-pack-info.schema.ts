import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const OPENED_PACK_INFO_MODEL = 'opened-pack-infos';

@Schema(Options)
export class OpenedPackInfo {
  @Prop({ default: null, type: Number })
  block_synced: number;
}

export type OpenedPackInfoDocument = HydratedDocument<OpenedPackInfo>;
export const OpenedPackInfoSchema =
  SchemaFactory.createForClass(OpenedPackInfo);
