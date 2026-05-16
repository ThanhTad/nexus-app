import {
  Inject,
  Logger,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import {
  ConnectedSocket,
  MessageBody,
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
import { WsProfilePipe } from 'src/auth/pipes/ws-profile.pipe';
import { SendMessageWsDto } from './dto/send-message.dto';
import type { AuthenticatedSocket } from 'src/types/socket';
import { WsThrottlerGuard } from 'src/auth/guards/ws-throttler.guard';

@UsePipes(WsProfilePipe)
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
  ) { }

  @SubscribeMessage('joinChannel')
  async handleJoinChannel(client: AuthenticatedSocket, channelId: string): Promise<void> {
    const profile = client.data.profile;
    if (!profile) return;

    await client.join(channelId);
    this.logger.log(`Client ${client.id} joined channel: ${channelId}`);
  }

  @UseGuards(WsThrottlerGuard)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: SendMessageWsDto,
  ) {
    const { content, fileUrl, channelId, serverId, replyToId } = payload;

    const profile = client.data.profile;
    if (!profile) return;

    try {
      const memberCacheKey = `member:${profile.id}:${serverId}`;
      let memberId = await this.redisClient.get(memberCacheKey);

      if (!memberId) {
        const member = await this.prisma.member.findFirst({
          where: { serverId, profileId: profile.id },
          select: { id: true },
        });

        if (!member) throw new Error('User is not a member of this server');

        memberId = member.id;

        await this.redisClient.set(memberCacheKey, memberId, {
          expiration: {
            type: 'EX',
            value: 86400,
          },
        });
      }

      const message = await this.prisma.message.create({
        data: { content, fileUrl, channelId, memberId, replyToId },
        // THAY ĐỔI include -> select ĐỂ GIẢM KÍCH THƯỚC PAYLOAD
        select: {
          id: true,
          content: true,
          fileUrl: true,
          channelId: true,
          memberId: true,
          replyToId: true,
          createdAt: true,
          updatedAt: true,
          isEdited: true,
          deleted: true,
          member: {
            select: {
              id: true,
              role: true,
              profile: {
                select: {
                  id: true,
                  name: true,
                  imageUrl: true,
                },
              },
            },
          },
          replyTo: {
            select: {
              id: true,
              content: true,
              member: {
                select: {
                  profile: {
                    select: {
                      id: true,
                      name: true,
                      imageUrl: true,
                    },
                  },
                },
              },
            },
          },
        },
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
  handleStartTyping(client: AuthenticatedSocket, payload: { channelId: string }): void {
    if (!client.data.profile) return;
    client.to(payload.channelId).emit('userTyping', {
      socketId: client.id,
      channelId: payload.channelId,
    });
  }

  @SubscribeMessage('stopTyping')
  handleStopTyping(client: AuthenticatedSocket, payload: { channelId: string }): void {
    if (!client.data.profile) return;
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
