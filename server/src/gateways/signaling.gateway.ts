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

interface AuthenticatedSocket extends Socket {
  data: { userId?: string; voiceChannelId?: string };
}

@WebSocketGateway({
  cors: { origin: process.env.FRONTEND_URL, credentials: true },
})
export class SignalingGateway implements OnGatewayDisconnect {
  @WebSocketServer() server!: Server;
  private readonly logger = new Logger(SignalingGateway.name);

  constructor(@Inject(REDIS_CLIENT) private redisClient: RedisClientType) {}

  // Xử lý khi người dùng ngắt kết nối đột ngột (đang trong kênh thoại)
  async handleDisconnect(client: AuthenticatedSocket) {
    const { userId, voiceChannelId } = client.data;
    if (userId && voiceChannelId) {
      await this.redisClient.hDel(`voice-channel:${voiceChannelId}`, client.id);
      this.server
        .to(voiceChannelId)
        .emit('user-left-voice', { userId, socketId: client.id });
      this.logger.log(
        `User ${userId} (${client.id}) auto-left voice channel ${voiceChannelId} on disconnect.`,
      );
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

    // Tối ưu #1: Dùng Redis Hash để quản lý user trong kênh thoại
    const usersInChannel = await this.redisClient.hGetAll(
      `voice-channel:${voiceChannelId}`,
    );
    client.emit('voice-channel-users', {
      channelId: voiceChannelId,
      users: usersInChannel,
    });

    await this.redisClient.hSet(
      `voice-channel:${voiceChannelId}`,
      client.id,
      userId,
    );
    client.data.voiceChannelId = voiceChannelId; // Lưu lại kênh đang tham gia để xử lý disconnect

    await client.join(voiceChannelId);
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

    await this.redisClient.hDel(`voice-channel:${voiceChannelId}`, client.id);
    client.data.voiceChannelId = undefined; // Xóa kênh đã lưu

    await client.leave(voiceChannelId);
    this.logger.log(
      `User ${userId} (${client.id}) left voice channel: ${voiceChannelId}`,
    );
    client
      .to(voiceChannelId)
      .emit('user-left-voice', { userId, socketId: client.id });
  }

  // Các handler chuyển tiếp tín hiệu không thay đổi vì chúng vốn đã stateless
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
}
