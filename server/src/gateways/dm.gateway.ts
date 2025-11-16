import { Inject, Logger, UsePipes } from '@nestjs/common';
import {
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
  ) {}

  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    client: AuthenticatedSocket,
    payload: { conversationId: string },
  ): Promise<void> {
    const { conversationId } = payload;
    const profile = client.data.profile!;
    if (!conversationId) return;

    const conversation = await this.prisma.conversation.findFirst({
      where: {
        id: conversationId,
        OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
      },
    });

    if (conversation) {
      const roomName = `conversation:${conversationId}`;
      await client.join(roomName);
      this.logger.log(
        `Client ${client.id} joined conversation room: ${roomName}`,
      );
    }
  }

  @SubscribeMessage('sendDirectMessage')
  async handleSendDirectMessage(
    client: AuthenticatedSocket,
    payload: { content: string; fileUrl?: string; conversationId: string },
  ) {
    const { content, fileUrl, conversationId } = payload;
    const profile = client.data.profile!;
    const profileId = profile.id;

    if (!conversationId) return;

    try {
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ profileOneId: profileId }, { profileTwoId: profileId }],
        },
      });
      if (!conversation)
        throw new Error('Conversation not found or unauthorized.');

      const directMessage = await this.prisma.directMessage.create({
        data: { content, fileUrl, conversationId, profileId },
        include: { profile: true },
      });

      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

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
