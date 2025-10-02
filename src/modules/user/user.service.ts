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
import { Web3Service } from '../web3/web3.service';
import {
  NUM_REFERRALS_COMMON_BONUS,
  NUM_REFERRALS_RARE_BONUS,
} from 'src/common/constants';
import { ConfigService } from '../config/config.service';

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
    private readonly configService: ConfigService,

    private readonly web3Service: Web3Service,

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
              { $inc: { num_referrals: 1 }, address: referrer.address },
              session,
            ),
            this.createUserReferrals(
              referrer._id,
              newUser._id,
              referrer.address,
              newUser.address,
              session,
            ),
          ]);
        }
        return newUser;
      });
    }

    return user;
  }

  findOneUserPointOriginAndUpdate(
    query: { [key: string]: any },
    update: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.userPointModel.findOneAndUpdate(query, update, {
      session,
      returnOriginal: true,
    });
  }

  getUsersEligibleWithReferral(isCommon: boolean) {
    let conditions = isCommon
      ? {
          num_referrals: { $gt: NUM_REFERRALS_COMMON_BONUS },
          is_common_bonus: false,
        }
      : {
          num_referrals: { $gt: NUM_REFERRALS_RARE_BONUS },
          is_rare_bonus: false,
        };

    return this.userPointModel.aggregate([
      {
        $match: conditions,
      },
      {
        $lookup: {
          from: 'user-referrals',
          localField: 'user_id',
          foreignField: 'referrer_id',
          as: 'referrals',
        },
      },
      { $unwind: '$referrals' },
      {
        $lookup: {
          from: 'tickets',
          localField: 'referrals.referred_user_address',
          foreignField: 'address',
          as: 'referredTickets',
        },
      },
      {
        $match: { 'referredTickets.0': { $exists: true } },
      },
      {
        $group: {
          _id: '$_id',
        },
      },
    ]);
  }

  getUsersAvailableToClaimBonus(isCommon: boolean) {
    let conditions = isCommon
      ? {
          is_common_bonus: true,
          is_claimed_common_bonus: { $ne: true },
          num_referrals: { $gte: NUM_REFERRALS_COMMON_BONUS },
        }
      : {
          is_rare_bonus: true,
          is_claimed_rare_bonus: { $ne: true },
          num_referrals: { $gte: NUM_REFERRALS_RARE_BONUS },
        };

    return this.userPointModel.aggregate([
      {
        $match: conditions,
      },
      { $limit: this.configService.MAX_USER_CLAIM_REFERRAL },
    ]);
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
    referrerAddress: string,
    referredUserAddress: string,
    session?: ClientSession,
  ) {
    return this.userReferralModel.create(
      [
        {
          referrer_id: referrerId,
          referred_user_id: referredUserId,
          referrer_address: referrerAddress,
          referred_user_address: referredUserAddress,
        },
      ],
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

  async processReferralBonuses(isCommon: boolean) {
    try {
      const userPoints = await this.getUsersEligibleWithReferral(isCommon);
      if (!userPoints.length) return;

      await Promise.allSettled(
        userPoints.map((userPoint) =>
          this.processReferralBonus({
            isCommon,
            userPointId: userPoint._id.toString(),
          }),
        ),
      );
    } catch (error) {
      this.logService.logError(error, 'updateUsersReferralBonuses');
      throw error;
    }
  }

  async processReferralBonus({
    isCommon,
    userPointId,
  }: {
    isCommon: boolean;
    userPointId: string;
  }) {
    try {
      const update = isCommon
        ? {
            is_common_bonus: true,
          }
        : {
            is_rare_bonus: true,
          };

      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        const originalUserPoint = await this.findOneUserPointOriginAndUpdate(
          {
            _id: new Types.ObjectId(userPointId),
          },
          update,
          session,
        );

        if (!originalUserPoint) return;

        if (
          isCommon
            ? originalUserPoint.is_common_bonus
            : originalUserPoint.is_rare_bonus
        ) {
          throw new Error('The user has successfully bonus');
        }

        const user = await this.findOne({
          _id: originalUserPoint.user_id,
        });

        if (!user) return;
      });
    } catch (error) {
      await this.logService.logError(error, 'updateUsersReferralBonus');
      throw error;
    }
  }

  async claimBonuses(isCommon: boolean) {
    try {
      const userPoints = await this.getUsersAvailableToClaimBonus(isCommon);
      if (!userPoints.length) return;

      await Promise.allSettled(
        userPoints.map((userPoint) =>
          this.claimBonus({ isCommon, userPointId: userPoint._id.toString() }),
        ),
      );
    } catch (error) {
      this.logService.logError(error, 'claimBonuses');
      throw error;
    }
  }

  async claimBonus({
    isCommon,
    userPointId,
  }: {
    isCommon: boolean;
    userPointId: string;
  }) {
    try {
      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        const updateIsClaimed = isCommon
          ? {
              is_claimed_common_bonus: true,
            }
          : {
              is_claimed_rare_bonus: true,
            };

        const originalUserPoint = await this.findOneUserPointOriginAndUpdate(
          {
            _id: new Types.ObjectId(userPointId),
          },
          updateIsClaimed,
          session,
        );

        if (!originalUserPoint) return;

        if (
          isCommon
            ? originalUserPoint.is_claimed_common_bonus
            : originalUserPoint.is_claimed_rare_bonus
        ) {
          throw new Error('The user has successfully claimed bonus');
        }

        const user = await this.findOne({
          _id: originalUserPoint.user_id,
        });

        if (!user) return;

        const tx = await this.web3Service.bonusReferral({
          isCommon: true,
          address: user.address,
        });

        const updateTxClaimed = isCommon
          ? { common_bonus_tx: tx }
          : { rare_bonus_tx: tx };
        await this.findOneUserPointOriginAndUpdate(
          {
            _id: new Types.ObjectId(userPointId),
          },
          updateTxClaimed,
          session,
        );
      });
    } catch (error) {
      await this.logService.logError(error, 'claimBonus');
      throw error;
    }
  }

  getMe(userId: Types.ObjectId) {
    return this.userModel.aggregate([{ $match: { _id: userId } }]);
  }

  findByAddress(address: string) {
    return this.userModel.findOne({ address });
  }
}
