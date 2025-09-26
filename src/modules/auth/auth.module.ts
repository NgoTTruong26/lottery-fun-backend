import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CacheManagerModule } from '../cache-manager/cache-manager.module';
import { UserModule } from '../user/user.module';
import { ConfigModule } from '../config/config.module';
import { LogModule } from '../log/log.module';

@Module({
  imports: [CacheManagerModule, UserModule, ConfigModule, LogModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
