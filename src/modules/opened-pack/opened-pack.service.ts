import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';

import { ClientSession, Connection, PaginateModel } from 'mongoose';
import {
  OPENED_PACK_MODEL,
  OpenedPackDocument,
} from './schema/opened-pack.schema';
import { LogService } from '../log/log.service';
import { Web3Service } from '../web3/web3.service';
import { ConfigService } from '../config/config.service';

@Injectable()
export class OpenedPackService {
  private isSynchronizing: boolean = false;

  constructor(
    @InjectModel(OPENED_PACK_MODEL)
    private readonly openedPackModel: PaginateModel<OpenedPackDocument>,
    private readonly logService: LogService,
    private readonly configService: ConfigService,
    private readonly web3Service: Web3Service,
    @InjectConnection()
    private readonly connection: Connection,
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
              $match: { commount_count: { $gt: 0 } },
            },
            {
              $group: {
                _id: null,
                total_commount_count: { $sum: '$commount_count' },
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
          total_commount_count: {
            $ifNull: [{ $arrayElemAt: ['$common.total_commount_count', 0] }, 0],
          },
          total_rare_count: {
            $ifNull: [{ $arrayElemAt: ['$rare.total_rare_count', 0] }, 0],
          },
        },
      },
    ]);

    return result || { total_commount_count: 0, total_rare_count: 0 };
  }
}
