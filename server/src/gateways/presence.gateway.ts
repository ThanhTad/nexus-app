import { Inject, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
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
  implements OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(PresenceGateway.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const { token } = client.handshake.auth as SocketAuth;
      if (!token) throw new UnauthorizedException('No token provider');

      const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
      const claims = (await verifyToken(token, { secretKey })) as ClerkClaims;
      const userId = claims.sub;

      (client as AuthenticatedSocket).data.userId = userId;

      const newCount = await this.redisClient.hIncrBy(
        'userConnections',
        userId,
        1,
      );

      if (newCount === 1) {
        this.server.emit('user-online', { userId });
      }

      const onlineUsers = await this.redisClient.hKeys('userConnections');
      client.emit('updateOnlineUsers', onlineUsers);

      const profile = await this.prisma.profile.findUnique({
        where: { userId },
      });
      if (profile) {
        const memberships = await this.prisma.member.findMany({
          where: { profileId: profile.id },
          select: { id: true, serverId: true },
        });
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

      this.logger.log(
        `Client connected: ${client.id}, UserID: ${userId}. Total connections: ${newCount}`,
      );
    } catch (error) {
      this.logger.error('Authentication failed', (error as Error).message);
      client.disconnect(true);
    }
  }

  async handleDisconnect(client: Socket) {
    const userId = (client as AuthenticatedSocket).data.userId;
    if (!userId) return;

    try {
      const count = await this.redisClient.hIncrBy(
        'userConnections',
        userId,
        -1,
      );
      if (count <= 0) {
        await this.redisClient.hDel('userConnections', userId);
        this.server.emit('user-offline', { userId });
      }
      this.logger.log(`User ${userId} disconnect. Left: ${count}`);
    } catch (err) {
      this.logger.error('Redis fail-safe', err);
    }
  }
}
