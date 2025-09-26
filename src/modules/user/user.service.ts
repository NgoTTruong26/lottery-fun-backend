import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { UserDocument, USERS_MODEL } from './schemas/user.schema';
import {
  Aggregate,
  ClientSession,
  Connection,
  PaginateModel,
  Types,
} from 'mongoose';
import RandExp from 'randexp';

import {
  USER_REFERRALS_MODEL,
  UserReferralDocument,
} from './schemas/user-referral.schema';
import { LogService } from '../log/log.service';
import {
  USER_POINTS_MODEL,
  UserPointDocument,
} from './schemas/user-point.schema';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(USERS_MODEL)
    private readonly userModel: PaginateModel<UserDocument>,
    @InjectModel(USER_REFERRALS_MODEL)
    private readonly userReferralModel: PaginateModel<UserReferralDocument>,
    @InjectModel(USER_POINTS_MODEL)
    private readonly userPointModel: PaginateModel<UserPointDocument>,
    private readonly logService: LogService,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  getPaginate(
    aggregate: Aggregate<any[]>,
    pageNumber: number,
    pageSize: number,
  ) {
    return this.userModel.aggregatePaginate(aggregate, {
      page: pageNumber,
      limit: pageSize,
    });
  }

  findOne(query: { [key: string]: any }) {
    return this.userModel.findOne(query);
  }

  async firstOrCreate(address: string, refCode: string) {
    let user = await this.findByAddress(address);
    const referrer = await this.findOne({ referral_code: refCode });

    if (!user) {
      const newRefCode = await this.newReferralCode();
      const session = await this.connection.startSession();

      user = await session.withTransaction(async () => {
        const [newUser] = await this.userModel.create(
          [
            {
              address,
              referral_code: newRefCode,
              username: address.slice(-4),
            },
          ],
          { session },
        );

        if (referrer) {
          await Promise.all([
            this.updateUserPoint(
              { user_id: referrer._id },
              { $inc: { num_referrals: 1 } },
              session,
            ),
            this.createUserReferrals(referrer._id, newUser._id, session),
          ]);
        }
        return newUser;
      });
      return user;
    }
  }

  // User points
  updateUserPoint(
    query: { [key: string]: any },
    update: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.userPointModel.updateOne(query, update, {
      session,
      upsert: true,
    });
  }

  // User referral
  createUserReferrals(
    referrerId: Types.ObjectId,
    referredUserId: Types.ObjectId,
    session?: ClientSession,
  ) {
    return this.userReferralModel.create(
      [{ referrer_id: referrerId, referred_user_id: referredUserId }],
      { session },
    );
  }

  async newReferralCode(): Promise<string> {
    let refCode: string;
    while (true) {
      refCode = new RandExp(/^[a-zA-Z]{6}$/).gen();
      const existRefCode = await this.findOne({ referral_code: refCode });
      if (!existRefCode) break;
    }
    return refCode;
  }

  getMe(userId: Types.ObjectId) {
    return this.userModel.aggregate([{ $match: { _id: userId } }]);
  }

  findByAddress(address: string) {
    return this.userModel.findOne({ address });
  }
}
