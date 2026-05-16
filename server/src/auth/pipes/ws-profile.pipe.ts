// src/gateways/pipes/ws-profile.pipe.ts

import { Inject, Injectable, PipeTransform } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthenticatedSocket } from 'src/types/socket';
import { REDIS_CLIENT } from 'src/redis/redis.constants';
import type { RedisClientType } from 'redis';
import { WsException } from '@nestjs/websockets';
import { Profile } from '@prisma/client';

@Injectable()
export class WsProfilePipe implements PipeTransform {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(REDIS_CLIENT) private readonly redisClient: RedisClientType,
  ) {}

  async transform(client: AuthenticatedSocket): Promise<AuthenticatedSocket> {
    if (!client || typeof client !== 'object' || !client.handshake) {
      return client;
    }

    client.data = client.data || {};

    if (client.data.profile) {
      return client as AuthenticatedSocket;
    }

    const userId = client.data.userId;
    if (!userId) {
      throw new WsException('Unauthorized: User ID not found on socket.');
    }

    try {
      // 1. Kiểm tra cache trước
      const cacheKey = `profile-cache:${userId}`;
      const cachedProfile = await this.redisClient.get(cacheKey);

      if (cachedProfile) {
        client.data.profile = JSON.parse(cachedProfile) as Profile;
        return client;
      }

      // 2. Cache miss, query từ DB
      const profile = await this.prisma.profile.findUnique({
        where: { userId },
      });

      if (!profile) {
        throw new WsException(
          `Forbidden: Profile not found for user ${userId}.`,
        );
      }

      // 3. Gắn profile vào client và lưu vào cache
      client.data.profile = profile;
      // Lưu cache trong 1 giờ (3600 giây)
      await this.redisClient.set(cacheKey, JSON.stringify(profile), {
        EX: 3600,
      });

      return client;
    } catch (error) {
      if (error instanceof WsException) throw error;
      throw new WsException(
        'An internal error occurred while fetching profile.',
      );
    }
  }
}
