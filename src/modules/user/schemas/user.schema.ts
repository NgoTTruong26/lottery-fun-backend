import { HydratedDocument, Types } from 'mongoose';
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Options } from 'src/common/config/mongoose.config';

export const USERS_MODEL = 'users';

@Schema(Options)
export class User {
  @Prop({
    required: true,
    index: true,
    unique: true,
  })
  address: string;

  @Prop({ required: true, unique: true, type: String })
  referral_code: string;

  @Prop({ required: true, type: String })
  username: string;

  referred_by?: Types.ObjectId;
  referred_by_code?: string;
}
export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
