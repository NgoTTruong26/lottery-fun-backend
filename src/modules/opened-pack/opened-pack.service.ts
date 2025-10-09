import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import {
  OPENED_PACK_INFO_MODEL,
  OpenedPackInfoDocument,
} from './schemas/opened-pack-info.schema';
import { ClientSession, PaginateModel } from 'mongoose';
import {
  OPENED_PACK_MODEL,
  OpenedPackDocument,
} from './schemas/opened-pack.schema';
import { LogService } from '../log/log.service';
import { Web3Service } from '../web3/web3.service';

@Injectable()
export class OpenedPackService {
  private isSynchronizing: boolean = false;

  constructor(
    @InjectModel(OPENED_PACK_INFO_MODEL)
    private readonly openedPackInfoModel: PaginateModel<OpenedPackInfoDocument>,
    @InjectModel(OPENED_PACK_MODEL)
    private readonly openedPackModel: PaginateModel<OpenedPackDocument>,
    private readonly logService: LogService,
    private readonly web3Service: Web3Service,
  ) {}

  bulkUpdateOpenedPacks(bulkUpdate: any[], session?: ClientSession) {
    return this.openedPackModel.bulkWrite(bulkUpdate, { session });
  }

  async startSyncCrawlEvent() {
    if (this.isSynchronizing) {
      return;
    }
    this.isSynchronizing = true;

    try {
      const currentBlock = await this.web3Service.getConfirmedBlockNumber();
      // const openedPackInfo = await
    } catch (error) {}
  }
}
