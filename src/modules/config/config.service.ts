import { Injectable } from '@nestjs/common';
import { NODE_ENV } from 'src/common/enums/env.enum';
import { ConfigService as ConfigNestService } from '@nestjs/config';

@Injectable()
export class ConfigService {
  public isProduction: boolean;
  public JWT_SECRET_KEY: string;

  // Redis
  public REDIS_HOST: string;
  public REDIS_PORT: number;
  public REDIS_DATABASE: number;

  // WEB3
  public RPC_URL: string;
  public RPC_RANDOM_URL: string;

  public CONTRACT_ADDRESS: string;
  public CONTRACT_RANDOM_ADDRESS: string;

  public MAX_TICKET_SYNC: number;
  public MAX_ROUND_SYNC: number;
  public MAX_TICKET: number;
  public MAX_ROUND: number;
  public MAX_USER_CLAIM_REFERRAL: number;
  public OPERATOR_LOTTERY_PRIVATE_KEY: string;
  public OPERATOR_RANDOM_PRIVATE_KEY: string;
  public CONTRACT_BLOCK_SYNCED: number;

  public MAX_OPENED_PACK_SIGNATURE: number;

  constructor(private configService: ConfigNestService) {
    this.isProduction =
      this.configService.get<NODE_ENV>('NODE_ENV') === NODE_ENV.production;
    this.JWT_SECRET_KEY = this.configService.get<string>('JWT_SECRET_KEY', '');

    // Redis
    this.REDIS_HOST =
      this.configService.get<string>('REDIS_HOST') || 'localhost';
    this.REDIS_PORT = this.configService.get<number>('REDIS_PORT') || 6379;
    this.REDIS_DATABASE = this.configService.get<number>('REDIS_DATABASE') || 0;

    // WEB3
    this.RPC_URL = this.configService.get<string>('RPC_URL', '');
    this.RPC_RANDOM_URL = this.configService.get<string>('RPC_RANDOM_URL', '');

    this.CONTRACT_ADDRESS = this.configService.get<string>(
      'CONTRACT_ADDRESS',
      '',
    );

    this.CONTRACT_RANDOM_ADDRESS = this.configService.get<string>(
      'CONTRACT_RANDOM_ADDRESS',
      '',
    );

    this.MAX_TICKET_SYNC = 1000;
    this.MAX_ROUND_SYNC = 100;
    this.MAX_TICKET = 5000;
    this.MAX_ROUND = 50;
    this.OPERATOR_LOTTERY_PRIVATE_KEY = this.configService.get<string>(
      'OPERATOR_LOTTERY_PRIVATE_KEY',
      '',
    );
    this.OPERATOR_RANDOM_PRIVATE_KEY = this.configService.get<string>(
      'OPERATOR_RANDOM_PRIVATE_KEY',
      '',
    );
    this.MAX_USER_CLAIM_REFERRAL = 100;
    this.MAX_OPENED_PACK_SIGNATURE = 100;
    this.CONTRACT_BLOCK_SYNCED =
      this.configService.get<number>('CONTRACT_BLOCK_SYNCED') || 1;
  }
}
