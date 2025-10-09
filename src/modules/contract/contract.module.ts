import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ContractService } from './contract.service';
import { ConfigModule } from '../config/config.module';
import { CONTRACTS_MODEL, ContractSchema } from './schema/contract.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: CONTRACTS_MODEL, schema: ContractSchema },
    ]),
    ConfigModule,
  ],
  controllers: [],
  providers: [ContractService],
  exports: [ContractService],
})
export class ContractModule {}
