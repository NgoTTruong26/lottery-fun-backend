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

  // AWS
  public AWS_ACCESS_KEY_ID: string;
  public AWS_SECRET_ACCESS_KEY: string;
  public AWS_S3_BUCKET: string;
  public AWS_S3_PATH: string;
  public AWS_REGION_NAME: string;
  public AWS_DOMAIN: string;

  // WEB3
  public RPC_URL: string;
  public ALCHEMY_RPC_URL: string;
  public CONTRACT_ADDRESS: string;
  public MAX_TICKET_SYNC: number;
  public MAX_ROUND_SYNC: number;
  public MAX_TICKET: number;
  public MAX_ROUND: number;
  public MAX_USER_CLAIM_REFERRAL: number;
  public OPERATOR_PRIVATE_KEY: string;

  constructor(private configService: ConfigNestService) {
    this.isProduction =
      this.configService.get<NODE_ENV>('NODE_ENV') === NODE_ENV.production;
    this.JWT_SECRET_KEY = this.configService.get<string>('JWT_SECRET_KEY', '');

    // Redis
    this.REDIS_HOST =
      this.configService.get<string>('REDIS_HOST') || 'localhost';
    this.REDIS_PORT = this.configService.get<number>('REDIS_PORT') || 6379;
    this.REDIS_DATABASE = this.configService.get<number>('REDIS_DATABASE') || 0;

    // AWS
    this.AWS_ACCESS_KEY_ID = this.configService.get<string>(
      'AWS_ACCESS_KEY_ID',
      '',
    );
    this.AWS_SECRET_ACCESS_KEY = this.configService.get<string>(
      'AWS_SECRET_ACCESS_KEY',
      '',
    );
    this.AWS_S3_BUCKET = this.configService.get<string>('AWS_S3_BUCKET', '');
    this.AWS_S3_PATH = this.configService.get<string>('AWS_S3_PATH', '');
    this.AWS_REGION_NAME = this.configService.get<string>(
      'AWS_REGION_NAME',
      '',
    );
    this.AWS_DOMAIN = this.configService.get<string>('AWS_DOMAIN', '');

    // WEB3
    this.RPC_URL = this.configService.get<string>('RPC_URL', '');
    this.ALCHEMY_RPC_URL = this.configService.get<string>(
      'ALCHEMY_RPC_URL',
      '',
    );

    this.CONTRACT_ADDRESS = this.configService.get<string>(
      'CONTRACT_ADDRESS',
      '',
    );
    this.MAX_TICKET_SYNC = 10;
    this.MAX_ROUND_SYNC = 10;
    this.MAX_TICKET = 100;
    this.MAX_ROUND = 100;
    this.OPERATOR_PRIVATE_KEY = this.configService.get<string>(
      'OPERATOR_PRIVATE_KEY',
      '',
    );
    this.MAX_USER_CLAIM_REFERRAL = 100;
  }
}
