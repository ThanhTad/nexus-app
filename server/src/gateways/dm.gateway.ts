import {
  Inject,
  Logger,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server } from 'socket.io';
import { PrismaService } from 'src/prisma/prisma.service';
import type { RedisClientType } from 'redis';
import type { AuthenticatedSocket } from 'src/types/socket';
import { WsProfilePipe } from 'src/auth/pipes/ws-profile.pipe';
import { REDIS_CLIENT } from 'src/redis/redis.constants';
import { SendDirectMessageWsDto } from './dto/send-dm.dto';
import { WsThrottlerGuard } from 'src/auth/guards/ws-throttler.guard';

@UsePipes(WsProfilePipe)
@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class DmGateway {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(DmGateway.name);

  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
  ) { }

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() payload: { conversationId: string },
  ): Promise<void> {
    const { conversationId } = payload;
    const profile = client.data.profile!;

    if (!conversationId || !profile) return;

    const cacheKey = `auth:conv:${conversationId}:${profile.id}`;
    const isAuthorized = await this.redisClient.get(cacheKey);

    if (!isAuthorized) {
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
        },
        select: { id: true },
      });

      if (!conversation) {
        this.logger.warn(
          `User ${profile.id} attempted to join unauthorized conversation ${conversationId}`,
        );
        return;
      }

      await this.redisClient.set(cacheKey, 'true', {
        expiration: {
          type: 'EX',
          value: 86400,
        },
      });
    }

    const roomName = `conversation:${conversationId}`;
    await client.join(roomName);
    this.logger.log(
      `Client ${client.id} joined conversation room: ${roomName}`,
    );
  }

  @UseGuards(WsThrottlerGuard)
  @UsePipes(new ValidationPipe({ whitelist: true }))
  @SubscribeMessage('sendDirectMessage')
  async handleSendDirectMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    payload: SendDirectMessageWsDto,
  ) {
    const { content, fileUrl, conversationId, replyToId } = payload;
    const profile = client.data.profile!;

    if (!conversationId || !profile) return;

    try {
      const directMessage = await this.prisma.directMessage.create({
        data: {
          content,
          fileUrl,
          conversationId,
          profileId: profile.id,
          replyToId,
        },

        select: {
          id: true,
          content: true,
          fileUrl: true,
          conversationId: true,
          profileId: true,
          replyToId: true,
          createdAt: true,
          updatedAt: true,
          isEdited: true,
          deleted: true,
          profile: {
            select: {
              id: true,
              name: true,
              imageUrl: true,
            },
          },
          replyTo: {
            select: {
              id: true,
              content: true,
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
      });

      await this.prisma.conversation
        .update({
          where: { id: conversationId },
          data: { lastMessageAt: new Date() },
        })
        .catch((err) =>
          this.logger.error('Failed to update conversation time', err),
        );

      const roomName = `conversation:${conversationId}`;
      this.server.to(roomName).emit('newDirectMessage', directMessage);
    } catch (error) {
      this.logger.error(
        `Error sending direct message: ${(error as Error).message}`,
      );
      client.emit('messageError', {
        message: 'Failed to send direct message.',
      });
    }
  }
}
