import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ContractDocument, CONTRACTS_MODEL } from './schema/contract.schema';
import { ClientSession, PaginateModel } from 'mongoose';
import { ConfigService } from '../config/config.service';

@Injectable()
export class ContractService {
  constructor(
    @InjectModel(CONTRACTS_MODEL)
    private readonly contractModel: PaginateModel<ContractDocument>,
    private readonly configService: ConfigService,
  ) {}

  findOneAndUpdate(
    query: { [key: string]: any },
    updateData: { [key: string]: any },
    session?: ClientSession,
  ) {
    return this.contractModel.findOneAndUpdate(query, updateData, {
      session,
    });
  }

  firstOrCreate() {
    return this.contractModel.findOneAndUpdate(
      {
        contract_address: this.configService.CONTRACT_ADDRESS,
      },
      {
        $setOnInsert: {
          block_synced: this.configService.CONTRACT_BLOCK_SYNCED,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
  }

  async updateBlockSynced(id: string, block_synced: number) {
    return await this.contractModel.updateOne({ _id: id }, { block_synced });
  }
}
