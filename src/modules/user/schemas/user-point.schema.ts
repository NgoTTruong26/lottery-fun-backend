import { HydratedDocument, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const USER_POINTS_MODEL = 'user-points';

@Schema(Options)
export class UserPoint {
  @Prop({ required: true, unique: true, type: Types.ObjectId })
  user_id: Types.ObjectId;

  @Prop({ required: true, type: String })
  address: string;

  @Prop({ required: true, type: Number, default: 0 })
  num_referrals: number;

  @Prop({ default: false, type: Boolean })
  is_common_bonus: boolean;

  @Prop({ default: false, type: Boolean })
  is_claimed_common_bonus: boolean;

  @Prop({ default: null, type: String })
  common_bonus_tx: string;

  @Prop({ default: false, type: Boolean })
  is_rare_bonus: boolean;

  @Prop({ default: false, type: Boolean })
  is_claimed_rare_bonus: boolean;

  @Prop({ default: null, type: String })
  rare_bonus_tx: string;

  @Prop({ default: false, type: Boolean })
  is_all_bonus: boolean;

  @Prop({ default: false, type: Boolean })
  is_claimed_all_bonus: boolean;

  @Prop({ default: null, type: String })
  all_bonus_tx: string;
}
export type UserPointDocument = HydratedDocument<UserPoint>;
export const UserPointSchema = SchemaFactory.createForClass(UserPoint);
