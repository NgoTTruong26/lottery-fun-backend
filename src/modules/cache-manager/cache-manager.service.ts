import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { ConfigService } from '../config/config.service';

@Injectable()
export class CacheManagerService {
  private redis: Redis;
  constructor(private readonly configService: ConfigService) {
    this.redis = new Redis({
      host: this.configService.REDIS_HOST,
      port: this.configService.REDIS_PORT,
      db: this.configService.REDIS_DATABASE,
    });
  }

  set(key: string, value: string, ttl?: number) {
    return ttl
      ? this.redis.set(key, value, 'EX', ttl)
      : this.redis.set(key, value);
  }
  get(key: string): Promise<string | null | undefined> {
    return this.redis.get(key);
  }
}
