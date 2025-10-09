import { HttpStatus, Module, ValidationPipe } from '@nestjs/common';
import {
  ConfigModule as ConfigNestModule,
  ConfigService as ConfigNestService,
} from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { AppController } from './app.controller';
import { ExceptionHandler } from './common/exceptions/exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptors';
import { AuthModule } from './modules/auth/auth.module';
import { CacheManagerModule } from './modules/cache-manager/cache-manager.module';
import { ConfigModule } from './modules/config/config.module';
import { LogModule } from './modules/log/log.module';
import { UserModule } from './modules/user/user.module';
import aggregatePaginate from './common/libs/mongoose-aggregate-paginate-v2';
import { JwtModule } from '@nestjs/jwt';
import { Web3Module } from './modules/web3/web3.module';
import { ScheduleModule } from '@nestjs/schedule';
import { BullModule } from '@nestjs/bullmq';
import { JobModule } from './modules/job/job.module';
import { RoundModule } from './modules/round/round.module';
import { AuthGuard } from './modules/auth/strategies/auth.guard';
import { OpenedPackModule } from './modules/opened-pack/opened-pack.module';
import { SyncEventModule } from './modules/sync-event/sync-event.module';

@Module({
  imports: [
    ConfigNestModule.forRoot({
      envFilePath: '.env',
    }),
    ...(process.env.EXCLUDE_QUEUE === 'true' ? [] : [ScheduleModule.forRoot()]),
    MongooseModule.forRootAsync({
      imports: [ConfigNestModule],
      inject: [ConfigNestService],
      useFactory: (config: ConfigNestService) => {
        return {
          uri: config.get<string>('MONGODB_URI'),
          directConnection: true,
          connectionFactory: (connection) => {
            connection.plugin(mongoosePaginate);
            connection.plugin(aggregatePaginate);
            return connection;
          },
        };
      },
    }),
    JwtModule.registerAsync({
      global: true,
      imports: [ConfigNestModule],
      inject: [ConfigNestService],
      useFactory: (config: ConfigNestService) => {
        return {
          global: true,
          secret: config.get<string>('JWT_SECRET_KEY'),
        };
      },
    }),
    BullModule.forRootAsync({
      imports: [ConfigNestModule],
      inject: [ConfigNestService],
      useFactory: (config: ConfigNestService) => ({
        connection: {
          host: config.get<string>('REDIS_HOST') || 'localhost',
          port: config.get<number>('REDIS_PORT') || 6379,
          db: config.get<number>('REDIS_DATABASE') || 0,
        },
        defaultJobOptions: {
          removeOnComplete: true,
          removeOnFail: true,
          lifo: false,
        },
      }),
    }),
    CacheManagerModule,
    ConfigModule,
    LogModule,
    UserModule,
    AuthModule,
    Web3Module,
    JobModule,
    RoundModule,
    OpenedPackModule,
    SyncEventModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_FILTER, useClass: ExceptionHandler },
    { provide: APP_GUARD, useClass: AuthGuard },

    {
      provide: APP_PIPE,
      useFactory: () => {
        return new ValidationPipe({
          transform: true,
          errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        });
      },
    },
  ],
})
export class AppModule {}
