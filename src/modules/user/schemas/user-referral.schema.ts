import { HydratedDocument, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const USER_REFERRALS_MODEL = 'user-referrals';

@Schema(Options)
export class UserReferral {
  @Prop({ required: true, type: Types.ObjectId })
  referrer_id: Types.ObjectId;

  @Prop({ required: true, type: String })
  referrer_address: string;

  @Prop({ required: true, unique: true, type: Types.ObjectId })
  referred_user_id: number;

  @Prop({ required: true, unique: true, type: String })
  referred_user_address: string;
}
export type UserReferralDocument = HydratedDocument<UserReferral>;
export const UserReferralSchema = SchemaFactory.createForClass(UserReferral);
