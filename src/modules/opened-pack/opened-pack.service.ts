import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';

import { ClientSession, PaginateModel } from 'mongoose';
import {
  OPENED_PACK_MODEL,
  OpenedPackDocument,
} from './schema/opened-pack.schema';

@Injectable()
export class OpenedPackService {
  constructor(
    @InjectModel(OPENED_PACK_MODEL)
    private readonly openedPackModel: PaginateModel<OpenedPackDocument>,
  ) {}

  bulkUpdateOpenedPacks(bulkUpdate: any[], session?: ClientSession) {
    return this.openedPackModel.bulkWrite(bulkUpdate, { session });
  }

  async info() {
    const [result] = await this.openedPackModel.aggregate([
      {
        $facet: {
          common: [
            {
              $match: { common_count: { $gt: 0 } },
            },
            {
              $group: {
                _id: null,
                total_common_count: { $sum: '$common_count' },
              },
            },
          ],
          rare: [
            {
              $match: { rare_count: { $gt: 0 } },
            },
            {
              $group: {
                _id: null,
                total_rare_count: { $sum: '$rare_count' },
              },
            },
          ],
        },
      },
      {
        $project: {
          total_common_count: {
            $ifNull: [{ $arrayElemAt: ['$common.total_common_count', 0] }, 0],
          },
          total_rare_count: {
            $ifNull: [{ $arrayElemAt: ['$rare.total_rare_count', 0] }, 0],
          },
        },
      },
    ]);

    return result || { total_common_count: 0, total_rare_count: 0 };
  }
}
