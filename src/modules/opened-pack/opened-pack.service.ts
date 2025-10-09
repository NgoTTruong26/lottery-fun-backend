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
}
