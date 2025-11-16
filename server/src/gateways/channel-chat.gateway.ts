import { Inject, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from 'src/prisma/prisma.service';
import type { RedisClientType } from 'redis';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import type { Message } from '@prisma/client';
import { REDIS_CLIENT } from 'src/redis/redis.constants';

interface AuthenticatedSocket extends Socket {
  data: { userId?: string };
}

interface CachedMembership {
  serverId: string;
  memberId: string;
}

interface UserCacheData {
  memberships: CachedMembership[];
}

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class ChannelChatGateway {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(ChannelChatGateway.name);

  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
    @InjectQueue('moderation') private moderationQueue: Queue,
  ) {}

  @SubscribeMessage('joinChannel')
  async handleJoinChannel(client: Socket, channelId: string): Promise<void> {
    await client.join(channelId);
    this.logger.log(`Client ${client.id} joined channel: ${channelId}`);
  }

  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    client: Socket,
    payload: {
      content: string;
      fileUrl?: string;
      channelId: string;
      serverId: string;
    },
  ) {
    const { content, fileUrl, channelId, serverId } = payload;
    const userId = (client as AuthenticatedSocket).data.userId;

    if (!userId) return;

    try {
      let memberId: string | undefined;

      // Tối ưu #2: Kiểm tra cache trước khi query DB
      const cachedString = await this.redisClient.get(`user-cache:${userId}`);
      if (cachedString) {
        const parsedData: unknown = JSON.parse(cachedString);
        if (
          typeof parsedData === 'object' &&
          parsedData !== null &&
          'memberships' in parsedData &&
          Array.isArray((parsedData as UserCacheData).memberships)
        ) {
          const cachedData = parsedData as UserCacheData;

          const membership = cachedData.memberships.find(
            (m) => m.serverId === serverId,
          );
          memberId = membership?.memberId;
        }
      }

      // Cache miss, fallback to DB
      if (!memberId) {
        const profile = await this.prisma.profile.findUnique({
          where: { userId },
        });
        if (!profile) throw new Error('Profile not found');
        const member = await this.prisma.member.findFirst({
          where: { serverId, profileId: profile.id },
        });
        if (!member) throw new Error('User is not a member of this server');
        memberId = member.id;
      }

      const message = await this.prisma.message.create({
        data: { content, fileUrl, channelId, memberId },
        include: { member: { include: { profile: true } } },
      });

      const addKey = `chat:${channelId}:messages`;
      this.server.to(channelId).emit(addKey, message);

      if (message.content) {
        await this.moderationQueue.add('checkMessage', { message });
      }
    } catch (error) {
      this.logger.error(`Error handling message: ${(error as Error).message}`);
      client.emit('messageError', { message: 'Failed to send message.' });
    }
  }

  @SubscribeMessage('startTyping')
  handleStartTyping(client: Socket, payload: { channelId: string }): void {
    client.to(payload.channelId).emit('userTyping', {
      socketId: client.id,
      channelId: payload.channelId,
    });
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(client: Socket, payload: { channelId: string }): void {
    client.to(payload.channelId).emit('userStoppedTyping', {
      socketId: client.id,
      channelId: payload.channelId,
    });
  }

  @OnEvent('message.moderated.deleted')
  handleMessageModerated(deletedMessage: Message): void {
    const updateKey = `chat:${deletedMessage.channelId}:messages:update`;
    this.server.to(deletedMessage.channelId).emit(updateKey, deletedMessage);
  }
}
