import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const CONTRACTS_MODEL = 'contracts';

@Schema(Options)
export class Contract {
  @Prop({ required: true, trim: true, index: true, unique: true })
  contract_address: string;

  @Prop({ default: 0, required: true })
  block_synced: number;
}

export type ContractDocument = HydratedDocument<Contract>;
export const ContractSchema = SchemaFactory.createForClass(Contract);
