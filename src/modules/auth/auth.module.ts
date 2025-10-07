import { forwardRef, Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { CacheManagerModule } from '../cache-manager/cache-manager.module';
import { UserModule } from '../user/user.module';
import { ConfigModule } from '../config/config.module';
import { LogModule } from '../log/log.module';
import { Web3Module } from '../web3/web3.module';

@Module({
  imports: [
    CacheManagerModule,
    UserModule,
    ConfigModule,
    LogModule,
    forwardRef(() => Web3Module),
  ],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
