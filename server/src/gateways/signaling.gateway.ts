import { Inject, Logger } from '@nestjs/common';
import {
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import type { RedisClientType } from 'redis';
import type {
  WebrtcAnswerPayload,
  WebrtcIceCandidatePayload,
  WebrtcOfferPayload,
} from 'src/types/signaling';
import { REDIS_CLIENT } from 'src/redis/redis.constants';
import { PrismaService } from 'src/prisma/prisma.service';
import { ChannelType } from '@prisma/client';

interface AuthenticatedSocket extends Socket {
  data: { userId?: string; voiceChannelId?: string; serverId?: string };
}

interface UserStatePayload {
  voiceChannelId: string;
  isMuted: boolean;
  isDeafened: boolean;
}

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class SignalingGateway implements OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(SignalingGateway.name);

  constructor(
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
    private prisma: PrismaService,
  ) { }

  private async getServerIdByChannelId(
    channelId: string,
  ): Promise<string | null> {
    const cacheKey = `channel:${channelId}:serverId`;

    const cachedServerId = await this.redisClient.get(cacheKey);
    if (cachedServerId) {
      return cachedServerId;
    }

    const channel = await this.prisma.channel.findUnique({
      where: { id: channelId },
      select: { serverId: true },
    });

    if (channel) {
      await this.redisClient.set(cacheKey, channel.serverId, { EX: 3600 * 24 });
      return channel.serverId;
    }

    return null;
  }

  @SubscribeMessage('get-server-voice-states')
  async handleGetServerVoiceStates(
    client: AuthenticatedSocket,
    payload: { serverId: string },
  ) {
    const { serverId } = payload;
    if (!serverId) return;

    const channels = await this.prisma.channel.findMany({
      where: {
        serverId,
        type: { in: [ChannelType.AUDIO, ChannelType.VIDEO] },
      },
      select: { id: true },
    });

    if (channels.length === 0) {
      client.emit('server-voice-states', {});
      return;
    }

    const promises = channels.map(async (channel) => {
      const rawUsers = await this.redisClient.hGetAll(
        `voice-channel:${channel.id}`,
      );

      const users = Object.entries(rawUsers).map(([userId, socketId]) => ({
        userId,
        socketId,
      }));

      return { channelId: channel.id, users };
    });

    const results = await Promise.all(promises);

    const response: Record<string, { userId: string; socketId: string }[]> = {};

    results.forEach((item) => {
      if (item.users.length > 0) {
        response[item.channelId] = item.users;
      }
    });

    client.emit('server-voice-states', response);

    await client.join(`server:${serverId}`);
    client.data.serverId = serverId;
  }

  async handleDisconnect(client: AuthenticatedSocket) {
    const { userId, voiceChannelId, serverId } = client.data;
    if (userId && voiceChannelId) {
      const currentSocketId = await this.redisClient.hGet(
        `voice-channel:${voiceChannelId}`,
        userId,
      );

      if (currentSocketId === client.id) {
        await this.redisClient.hDel(`voice-channel:${voiceChannelId}`, userId);

        this.server
          .to(voiceChannelId)
          .emit('user-left-voice', { userId, socketId: client.id });

        if (serverId) {
          this.server.to(`server:${serverId}`).emit('server-voice-update', {
            type: 'leave',
            userId,
            voiceChannelId,
            socketId: client.id,
          });
        }
        this.logger.log(
          `User ${userId} (${client.id}) auto-left voice channel ${voiceChannelId} on disconnect.`,
        );
      } else {
        this.logger.log(
          `User ${userId} reconnect detected. Skipped removing from voice channel.`,
        );
      }
    }
  }

  @SubscribeMessage('join-voice-channel')
  async handleJoinVoiceChannel(
    client: AuthenticatedSocket,
    payload: { voiceChannelId: string },
  ) {
    const { voiceChannelId } = payload;
    const userId = client.data.userId;
    if (!voiceChannelId || !userId) return;

    const usersInChannel = await this.redisClient.hGetAll(
      `voice-channel:${voiceChannelId}`,
    );
    client.emit('voice-channel-users', {
      channelId: voiceChannelId,
      users: usersInChannel,
    });

    await this.redisClient.hSet(
      `voice-channel:${voiceChannelId}`,
      userId,
      client.id,
    );
    client.data.voiceChannelId = voiceChannelId;
    await client.join(voiceChannelId);

    const serverId = await this.getServerIdByChannelId(voiceChannelId);
    if (serverId) {
      client.data.serverId = serverId;

      await client.join(`server:${serverId}`);

      this.server.to(`server:${serverId}`).emit('server-voice-update', {
        type: 'join',
        userId,
        voiceChannelId,
        socketId: client.id,
      });
    }

    this.logger.log(
      `User ${userId} (${client.id}) joined voice channel: ${voiceChannelId}`,
    );
    client
      .to(voiceChannelId)
      .emit('user-joined-voice', { userId, socketId: client.id });
  }

  @SubscribeMessage('leave-voice-channel')
  async handleLeaveVoiceChannel(
    client: AuthenticatedSocket,
    payload: { voiceChannelId: string },
  ) {
    const { voiceChannelId } = payload;
    const userId = client.data.userId;
    if (!voiceChannelId || !userId) return;

    await this.redisClient.hDel(`voice-channel:${voiceChannelId}`, userId);
    client.data.voiceChannelId = undefined;

    await client.leave(voiceChannelId);

    const serverId =
      client.data.serverId ||
      (await this.getServerIdByChannelId(voiceChannelId));
    if (serverId) {
      this.server.to(`server:${serverId}`).emit('server-voice-update', {
        type: 'leave',
        userId,
        voiceChannelId,
        socketId: client.id,
      });
    }

    client
      .to(voiceChannelId)
      .emit('user-left-voice', { userId, socketId: client.id });

    this.logger.log(
      `User ${userId} (${client.id}) left voice channel: ${voiceChannelId}`,
    );
  }

  @SubscribeMessage('webrtc-offer')
  handleWebrtcOffer(client: Socket, payload: WebrtcOfferPayload): void {
    this.server.to(payload.targetSocketId).emit('webrtc-offer', {
      senderSocketId: client.id,
      offer: payload.offer,
    });
  }

  @SubscribeMessage('webrtc-answer')
  handleWebrtcAnswer(client: Socket, payload: WebrtcAnswerPayload): void {
    this.server.to(payload.targetSocketId).emit('webrtc-answer', {
      senderSocketId: client.id,
      answer: payload.answer,
    });
  }

  @SubscribeMessage('webrtc-ice-candidate')
  handleWebrtcIceCandidate(
    client: Socket,
    payload: WebrtcIceCandidatePayload,
  ): void {
    this.server.to(payload.targetSocketId).emit('webrtc-ice-candidate', {
      senderSocketId: client.id,
      candidate: payload.candidate,
    });
  }

  @SubscribeMessage('user-state-change')
  handleUserStateChange(
    client: AuthenticatedSocket,
    payload: UserStatePayload,
  ) {
    const { voiceChannelId, isMuted, isDeafened } = payload;
    client.to(voiceChannelId).emit('user-state-updated', {
      socketId: client.id,
      isMuted,
      isDeafened,
    });
  }
}
