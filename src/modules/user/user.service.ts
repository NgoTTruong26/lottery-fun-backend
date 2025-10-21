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
import { Web3Service } from '../web3/web3.service';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(USERS_MODEL)
    private readonly userModel: PaginateModel<UserDocument>,
    @InjectModel(USER_REFERRALS_MODEL)
    private readonly userReferralModel: PaginateModel<UserReferralDocument>,
    @InjectModel(USER_POINTS_MODEL)
    private readonly userPointModel: PaginateModel<UserPointDocument>,
    private readonly web3Service: Web3Service,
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
      num_referrals: { $gte: config.threshold },
      [config.flag]: false,
    };
    const pipeline = [
      ...this.referralAggregate(matchStage),
      {
        $group: {
          _id: '$_id',
          num_groups_referral: { $sum: 1 },
        },
      },
      {
        $match: {
          num_groups_referral: { $gte: config.threshold },
        },
      },
    ];

    return this.userPointModel.aggregate(pipeline);
  }

  async referralInfo(address: string) {
    const matchStage = { address };

    const pipeline = [
      ...this.referralAggregate(matchStage),
      {
        $group: {
          _id: '$_id',
          is_common_bonus: { $first: '$is_common_bonus' },
          is_rare_bonus: { $first: '$is_rare_bonus' },
          is_all_bonus: { $first: '$is_all_bonus' },
          is_claimed_common: { $first: '$is_claimed_common' },
          is_claimed_rare: { $first: '$is_claimed_rare' },
          is_claimed_all: { $first: '$is_claimed_all' },
          total_referral: { $sum: 1 },
        },
      },
    ];

    const [result] = await this.userPointModel.aggregate(pipeline);
    return result || { total_referral: 0 };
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

  async processReferralBonuses(referralType: any) {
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

  async getMe(userId: Types.ObjectId) {
    const [user] = await this.userModel.aggregate([
      {
        $match: {
          _id: userId,
        },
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
      {
        $project: {
          _id: 1,
          referred_by: 1,
          referred_by_code: 1,
          address: 1,
          referral_code: 1,
          username: 1,
        },
      },
    ]);

    return user;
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

    return this.userModel.findOneAndUpdate({ _id: userId }, updateData, {
      returnDocument: 'after',
    });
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

  async claimReferral(address: string, referralType: ReferralType) {
    const config = referralConfig[referralType];
    const userPoint = await this.referralInfo(address);
    if (!userPoint || !userPoint[config.flag]) {
      throw new BadRequestException('Cannot claim referral');
    }

    const session = await this.connection.startSession();
    return session.withTransaction(async () => {
      const userPointOrigin = await this.findOneUserPointOriginAndUpdate(
        {
          _id: userPoint._id,
        },
        {
          [config.is_claimed]: true,
        },
        session,
      );

      if (!userPointOrigin) return;

      if (userPointOrigin[config.is_claimed]) {
        throw new BadRequestException('User claimed!');
      }

      const tx = await this.web3Service.bonusReferral({
        referralType,
        address,
      });

      await this.findOneUserPointOriginAndUpdate(
        {
          _id: userPointOrigin._id,
        },
        {
          [config.clamied_tx]: tx,
        },
        session,
      );
    });
  }

  async insertUsers(listAddress: string[]) {
    let bulkUsers: any = [];

    listAddress.forEach((address) => {
      bulkUsers.push({
        updateOne: {
          filter: {
            address,
          },
          update: {
            $set: {
              address,
              referral_code: address.slice(-5),
              username: address.slice(-4),
            },
          },
          upsert: true,
        },
      });
    });
    return this.userModel.bulkWrite(bulkUsers);
  }
}
