import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import {
  Aggregate,
  ClientSession,
  Connection,
  PaginateModel,
  Types,
} from 'mongoose';
import RandExp from 'randexp';
import { UserDocument, USERS_MODEL } from './schemas/user.schema';

import { referralConfig } from 'src/common/config/referral.config';
import { ReferralType } from 'src/common/enums/referral-type.enum';
import { LogService } from '../log/log.service';
import {
  USER_POINTS_MODEL,
  UserPointDocument,
} from './schemas/user-point.schema';
import {
  USER_REFERRALS_MODEL,
  UserReferralDocument,
} from './schemas/user-referral.schema';
import { UpdateProfileDto } from './dto/update-profile-dto';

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

  getUsersEligibleWithReferral(referralType: ReferralType) {
    let config = referralConfig[referralType];
    const matchStage = {
      num_referrals: { $gt: config.threshold },
      [config.flag]: false,
    };

    const pipeline = [
      ...this.referralAggregate(matchStage),
      {
        $group: {
          _id: '$_id',
        },
      },
    ];

    return this.userPointModel.aggregate(pipeline);
  }

  referralCount(address: string) {
    const matchStage = { address };

    const pipeline = [
      ...this.referralAggregate(matchStage),
      { $count: 'total_referral' },
    ];

    return this.userPointModel.aggregate(pipeline);
  }

  private referralAggregate(matchStage: any) {
    return [
      { $match: matchStage },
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
        $lookup: {
          from: 'opened-packs',
          localField: 'referrals.referred_user_address',
          foreignField: 'address',
          as: 'referredPacks',
        },
      },
      {
        $match: {
          $or: [
            { 'referredTickets.0': { $exists: true } },
            { 'referredPacks.0': { $exists: true } },
          ],
        },
      },
    ];
  }

  // User points
  updateUserPoint(
    query: { [key: string]: any },
    update: { [key: string]: any },
    session?: ClientSession,
  ) {
    console.log(query, update);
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

  async processReferralBonuses(referralType: ReferralType) {
    if (referralType === undefined) return;
    try {
      const userPoints = await this.getUsersEligibleWithReferral(referralType);
      if (!userPoints.length) return;

      await Promise.allSettled(
        userPoints.map((userPoint) =>
          this.processReferralBonus({
            referralType,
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
    referralType,
    userPointId,
  }: {
    referralType: ReferralType;
    userPointId: string;
  }) {
    let config = referralConfig[referralType];

    try {
      const session = await this.connection.startSession();
      await session.withTransaction(async () => {
        const originalUserPoint = await this.findOneUserPointOriginAndUpdate(
          {
            _id: new Types.ObjectId(userPointId),
          },
          {
            [config.flag]: true,
          },
          session,
        );

        if (!originalUserPoint) return;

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

  getMe(userId: Types.ObjectId) {
    return this.userModel.aggregate([{ $match: { _id: userId } }]);
  }

  findByAddress(address: string) {
    return this.userModel.findOne({ address });
  }

  async countAllUsers() {
    const totalUsers = await this.userModel.countDocuments();
    return {
      total_users: totalUsers,
    };
  }

  async updateProfile(
    userId: Types.ObjectId,
    updateProfileDto: UpdateProfileDto,
  ) {
    try {
      const [user, referrer] = await Promise.all([
        this.getUserWithReferredBy({ _id: userId }),
        this.findOne({ referral_code: updateProfileDto.referred_by }),
      ]);

      if (!user) {
        throw Error('User not found');
      }

      if (updateProfileDto.referred_by?.length) {
        if (
          user?.referred_by_code?.length &&
          user?.referred_by_code !== updateProfileDto.referred_by
        ) {
          throw new BadRequestException('Cannot update referrer');
        }

        if (!referrer) {
          throw new BadRequestException('Referral code not found');
        }

        if (user._id.toString() === referrer._id.toString()) {
          throw new BadRequestException(
            'Cannot apply the referral code using your code',
          );
        }
        const updateData: any = {};
        if (updateProfileDto.username) {
          const existUsername = await this.findOne({
            _id: { $ne: userId },
            username: updateProfileDto.username,
          });
          if (existUsername) {
            throw new BadRequestException('Username already exist!');
          }
          updateData.username = updateProfileDto.username;
        }

        const session = await this.connection.startSession();
        return session.withTransaction(async () => {
          if (!user?.referred_by_code?.length && referrer) {
            await this.userPointModel.updateOne(
              { user_id: referrer._id, address: referrer.address },
              { $inc: { num_referrals: 1 } },
              { session, upsert: true },
            );
            this.createUserReferrals(
              referrer._id,
              user._id,
              referrer.address,
              user.address,
              session,
            );
          }
          return this.userModel.findOneAndUpdate({ _id: userId }, updateData, {
            session,
            returnDocument: 'after',
          });
        });
      }
    } catch (error) {
      console.log(error);
    }
  }

  async getUserWithReferredBy(query: {
    [key: string]: any;
  }): Promise<UserDocument | null> {
    const [user] = await this.userModel.aggregate([
      {
        $match: query,
      },
      {
        $lookup: {
          from: USER_REFERRALS_MODEL,
          localField: '_id',
          foreignField: 'referred_user_id',
          as: 'user_referrals',
        },
      },
      {
        $addFields: { referrer_id: { $first: '$user_referrals.referrer_id' } },
      },
      {
        $lookup: {
          from: USERS_MODEL,
          localField: 'referrer_id',
          foreignField: '_id',
          as: 'referrers',
        },
      },
      {
        $addFields: {
          referred_by: { $first: '$user_referrals.referrer_id' },
          referred_by_code: { $first: '$referrers.referral_code' },
        },
      },
    ]);

    return user;
  }
}
