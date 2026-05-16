import { Inject, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from 'src/prisma/prisma.service';
import { verifyToken } from '@clerk/backend';
import { ClerkClaims } from 'src/types/clerk';
import type { RedisClientType } from 'redis';
import { REDIS_CLIENT } from 'src/redis/redis.constants';

interface SocketAuth {
  token?: string;
}

interface AuthenticatedSocket extends Socket {
  data: { userId?: string };
}

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class PresenceGateway
  implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(PresenceGateway.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
  ) { }

  // Xóa bỏ afterInit và onModuleDestroy vì không còn dùng setInterval nữa

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const { token } = client.handshake.auth as SocketAuth;
      if (!token) throw new UnauthorizedException('No token provider');

      const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
      if (!secretKey) throw new Error('Missing Clerk secret');

      const claims = (await verifyToken(token, { secretKey })) as ClerkClaims;
      const userId = claims.sub;
      client.data.userId = userId;

      const presenceKey = `presence:user:${userId}`;
      await this.redisClient.set(presenceKey, 'online', { EX: 45 });

      const profile = await this.prisma.profile.findUnique({
        where: { userId },
      });

      if (profile) {
        const memberships = await this.prisma.member.findMany({
          where: { profileId: profile.id },
          select: { id: true, serverId: true },
        });

        const serverRooms = memberships.map((m) => `server:${m.serverId}`);

        // 1. Cho user join vào các room tương ứng với các server họ tham gia
        if (serverRooms.length > 0) {
          await client.join(serverRooms);

          // 2. Báo cho những người trong server biết user này vừa online
          serverRooms.forEach((room) => {
            client.to(room).emit('user_status_change', {
              userId,
              status: 'online',
            });
          });
        }

        const cacheData = {
          profileId: profile.id,
          memberships: memberships.map((m) => ({
            memberId: m.id,
            serverId: m.serverId,
          })),
        };
        await this.redisClient.set(
          `user-cache:${userId}`,
          JSON.stringify(cacheData),
          { EX: 3600 },
        );
      }

      this.logger.log(`Client connected: ${client.id}, UserID: ${userId}`);
    } catch (error) {
      this.logger.error('Authentication failed', (error as Error).message);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    const userId = client.data.userId;
    if (!userId) return;

    try {
      await this.redisClient.del(`presence:user:${userId}`);

      // Báo cho những người trong chung server biết user này vừa offline
      const cacheDataStr = await this.redisClient.get(`user-cache:${userId}`);
      if (cacheDataStr) {
        const cacheData = JSON.parse(cacheDataStr);
        const serverRooms = cacheData.memberships.map(
          (m: any) => `server:${m.serverId}`,
        );

        serverRooms.forEach((room: string) => {
          client.to(room).emit('user_status_change', {
            userId,
            status: 'offline',
          });
        });
      }

      this.logger.log(`User ${userId} disconnected`);
    } catch (err) {
      this.logger.error('Redis fail-safe', err);
    }
  }

  @SubscribeMessage('heartbeat')
  async handleHeartbeat(@ConnectedSocket() client: AuthenticatedSocket) {
    const userId = client.data.userId;
    if (userId) {
      const presenceKey = `presence:user:${userId}`;
      // Chỉ update TTL, không cần broadcast gì cả
      await this.redisClient.set(presenceKey, 'online', { EX: 45 });
    }
  }

  // Frontend gọi API này 1 lần lúc mới vào app để lấy list online ban đầu
  @SubscribeMessage('getInitialPresence')
  async handleGetInitialPresence(@ConnectedSocket() client: AuthenticatedSocket) {
    const userId = client.data.userId;
    if (!userId) return;

    try {
      const cacheDataStr = await this.redisClient.get(`user-cache:${userId}`);
      if (!cacheDataStr) return;

      const cacheData = JSON.parse(cacheDataStr);
      const serverIds = cacheData.memberships.map((m: any) => m.serverId);

      if (serverIds.length === 0) {
        client.emit('initialOnlineUsers', []);
        return;
      }

      // Lấy tất cả member của các server mà user này tham gia
      const members = await this.prisma.member.findMany({
        where: { serverId: { in: serverIds } },
        select: { profile: { select: { userId: true } } },
        distinct: ['profileId'],
      });

      const uniqueUserIds = members.map((m) => m.profile.userId);
      const onlineUsers: string[] = [];

      // Dùng mGet của Redis để check hàng loạt, cực kì nhanh và tối ưu O(1)
      if (uniqueUserIds.length > 0) {
        const presenceKeys = uniqueUserIds.map((id) => `presence:user:${id}`);
        const statuses = await this.redisClient.mGet(presenceKeys);

        uniqueUserIds.forEach((id, index) => {
          if (statuses[index] === 'online') {
            onlineUsers.push(id);
          }
        });
      }

      client.emit('initialOnlineUsers', onlineUsers);
    } catch (error) {
      this.logger.error('Error fetching initial presence', error);
    }
  }
}