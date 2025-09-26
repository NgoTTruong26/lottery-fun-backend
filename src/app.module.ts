import { HttpStatus, Module, ValidationPipe } from '@nestjs/common';
import {
  ConfigModule as ConfigNestModule,
  ConfigService as ConfigNestService,
} from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import mongoosePaginate from 'mongoose-paginate-v2';
import { AppController } from './app.controller';
import { ExceptionHandler } from './common/exceptions/exception.filter';
import { TransformInterceptor } from './common/interceptors/transform.interceptors';
import { AuthModule } from './modules/auth/auth.module';
import { CacheManagerModule } from './modules/cache-manager/cache-manager.module';
import { ConfigModule } from './modules/config/config.module';
import { LogModule } from './modules/log/log.module';
import { S3Module } from './modules/s3/s3.module';
import { UserModule } from './modules/user/user.module';
import aggregatePaginate from './common/libs/mongoose-aggregate-paginate-v2';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    ConfigNestModule.forRoot({
      envFilePath: '.env',
    }),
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
    S3Module,
    CacheManagerModule,
    ConfigModule,
    LogModule,
    UserModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [
    { provide: APP_INTERCEPTOR, useClass: TransformInterceptor },
    { provide: APP_FILTER, useClass: ExceptionHandler },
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
