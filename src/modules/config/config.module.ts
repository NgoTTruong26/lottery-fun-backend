import { ConfigService as ConfigNestService } from '@nestjs/config';
import { Module } from '@nestjs/common';
import { ConfigService } from './config.service';

@Module({
  providers: [ConfigService, ConfigNestService],
  exports: [ConfigService],
})
export class ConfigModule {}
