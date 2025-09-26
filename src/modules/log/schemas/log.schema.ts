import { Document } from 'mongoose';
import { Schema as MongooseSchema } from 'mongoose';

import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const LOGS_MODEL = 'logs';

@Schema(Options)
export class Logs {
  @Prop({ required: true, index: true, type: String })
  method_name: string;

  @Prop({ type: String })
  message: string;

  @Prop({ type: String })
  file_name: string;

  @Prop({ type: String })
  file_path: string;

  @Prop({ type: Number, default: -1 })
  line_number: number;

  @Prop({ required: false, default: -1 })
  status: number;

  @Prop({ default: null, type: MongooseSchema.Types.Mixed })
  error: any;

  @Prop({ default: null, type: String })
  context: string;
}

export type LogDocument = Logs & Document;
export const LogSchema = SchemaFactory.createForClass(Logs);
