import { forwardRef, Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { USERS_MODEL, UserSchema } from './schemas/user.schema';

import { LogModule } from '../log/log.module';
import {
  USER_POINTS_MODEL,
  UserPointSchema,
} from './schemas/user-point.schema';
import {
  USER_REFERRALS_MODEL,
  UserReferralSchema,
} from './schemas/user-referral.schema';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { TicketModule } from '../ticket/ticket.module';
import { ConfigModule } from '../config/config.module';
import { Web3Module } from '../web3/web3.module';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: USERS_MODEL, schema: UserSchema },
      { name: USER_POINTS_MODEL, schema: UserPointSchema },
      { name: USER_REFERRALS_MODEL, schema: UserReferralSchema },
    ]),
    forwardRef(() => TicketModule),
    forwardRef(() => Web3Module),
    LogModule,
    ConfigModule,
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
