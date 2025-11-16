import { Global, Module } from '@nestjs/common';
import {
  REDIS_CLIENT,
  REDIS_PUB_CLIENT,
  REDIS_SUB_CLIENT,
} from './redis.constants';
import { ConfigService } from '@nestjs/config';
import { createClient } from 'redis';
import type { RedisClientType } from 'redis';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: async (configService: ConfigService) => {
        const client = createClient({
          url: configService.get<string>('REDIS_URL', 'redis://localhost:6379'),
        });
        await client.connect();
        return client;
      },
      inject: [ConfigService],
    },
    {
      provide: REDIS_PUB_CLIENT,
      useFactory: async (redisClient: RedisClientType) => {
        const duplicate = redisClient.duplicate();
        await duplicate.connect();
        return duplicate;
      },
      inject: [REDIS_CLIENT],
    },
    {
      provide: REDIS_SUB_CLIENT,
      useFactory: async (redisClient: RedisClientType) => {
        const duplicate = redisClient.duplicate();
        await duplicate.connect();
        return duplicate;
      },
      inject: [REDIS_CLIENT],
    },
  ],
  exports: [REDIS_CLIENT, REDIS_PUB_CLIENT, REDIS_SUB_CLIENT],
})
export class RedisModule {}
