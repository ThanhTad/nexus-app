import { verifyToken } from '@clerk/backend';
import { InjectQueue } from '@nestjs/bullmq';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OnEvent } from '@nestjs/event-emitter';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Message } from '@prisma/client';
import { Queue } from 'bullmq';
import { Server, Socket } from 'socket.io';
import {
  addUserToChannel,
  getUsersInChannel,
  removeUserFromAllChannels,
  removeUserFromChannel,
} from 'src/helper/voice-channel-users';
import { PrismaService } from 'src/prisma/prisma.service';
import { ClerkClaims } from 'src/types/clerk';
import type {
  WebrtcAnswerPayload,
  WebrtcIceCandidatePayload,
  WebrtcOfferPayload,
} from 'src/types/signaling';

interface SocketAuth {
  token?: string;
}

interface AuthenticatedSocket extends Socket {
  data: {
    userId?: string;
  };
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  // Inject WebSocket Server instance
  @WebSocketServer()
  server!: Server;

  private userConnections = new Map<string, number>();
  private voiceChannelUsers = new Map<string, Map<string, string>>();
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
    @InjectQueue('moderation') private moderationQueue: Queue,
  ) {}

  /**
   * Xử lý khi có một client mới kết nối.
   * Đây là nơi chúng ta xác thực người dùng.
   */
  async handleConnection(client: Socket) {
    try {
      const { token } = client.handshake.auth as SocketAuth;
      if (!token) {
        throw new UnauthorizedException('No token provider');
      }

      const secretKey = this.configService.get<string>('CLERK_SECRET_KEY');
      const claims = (await verifyToken(token, { secretKey })) as ClerkClaims;
      const userId = claims.sub;

      // Gắn userId vào socket để sử dụng sau này
      (client as AuthenticatedSocket).data.userId = userId;

      const currentConnections = this.userConnections.get(userId) || 0;
      this.userConnections.set(userId, currentConnections + 1);

      if (currentConnections === 0) {
        this.server.emit(
          'updateOnlineUsers',
          Array.from(this.userConnections.keys()),
        );
      }

      this.logger.log(
        `Client connected: ${client.id}, UserID: ${userId}. Connections for user: ${currentConnections + 1}`,
      );
    } catch (error) {
      this.logger.error('Authentication failed', (error as Error).message);
      client.disconnect(true);
    }
  }

  /**
   * Xử lý khi một client ngắt kết nối.
   */
  handleDisconnect(client: Socket) {
    const userId = (client as AuthenticatedSocket).data.userId;
    if (userId && this.userConnections.has(userId)) {
      // 1. Lấy số kết nối hiện tại
      const currentConnections = this.userConnections.get(userId)!;

      // 2. Nếu đây là kết nối cuối cùng
      if (currentConnections <= 1) {
        // Xóa user khỏi Map
        this.userConnections.delete(userId);
        // chỉ emit userId vừa offline
        this.server.emit('user-offline', { userId });
      } else {
        // Nếu không, chỉ cần giảm số kết nối đi 1
        this.userConnections.set(userId, currentConnections - 1);
      }
      const remaining = this.userConnections.get(userId) ?? 0;
      this.logger.log(
        `Client disconnected: ${client.id}, UserID: ${userId}. Remaining connections: ${remaining}`,
      );
    }

    // --- Xử lý voiceChannelUsers (voice disconnect) ---
    const removed = removeUserFromAllChannels(
      this.voiceChannelUsers,
      client.id,
    );
    for (const { channelId, userId: removedUserId } of removed) {
      client.to(channelId).emit('user-left-voice', {
        userId: removedUserId,
        socketId: client.id,
      });
    }
  }

  /**
   * [Task] Logic để người dùng join phòng (channel)
   * Client sẽ emit sự kiện 'joinChannel' với payload là channelId
   */
  @SubscribeMessage('joinChannel')
  async handleJoinChannel(client: Socket, channelId: string): Promise<void> {
    await client.join(channelId);
    this.logger.log(`Client ${client.id} joined channel: ${channelId}`);
    // Có thể emit một sự kiện thông báo ai đó đã vào kênh
    // client.to(channelId).emit('userJoined', client.data.userId);
  }

  /**
   * [Task] Lắng nghe sự kiện 'sendMessage', lưu và phát tin nhắn
   * Client sẽ emit sự kiện 'sendMessage' với payload là { content, channelId, serverId }
   */
  @SubscribeMessage('sendMessage')
  async handleSendMessage(
    client: Socket,
    payload: {
      content: string;
      fileUrl?: string;
      channelId: string;
      serverId: string;
    },
  ): Promise<void> {
    const { content, fileUrl, channelId, serverId } = payload;
    const userId = (client as AuthenticatedSocket).data.userId;

    if (!content || !channelId || !serverId || !userId) {
      this.logger.warn('Invalid sendMessage payload from client:', client.id);
      return;
    }

    if (!fileUrl && !content) {
      this.logger.warn('Empty message payload received.');
      return;
    }

    try {
      // 1. Xác thực quyền: User có phải là thành viên của server này không?
      const profile = await this.prisma.profile.findUnique({
        where: { userId },
      });
      if (!profile) throw new Error('Profile not found');

      const member = await this.prisma.member.findFirst({
        where: {
          serverId: serverId,
          profileId: profile.id,
        },
      });
      if (!member) throw new Error('User is not a member of this server');

      // 2. [Task] Lưu tin nhắn vào database
      const message = await this.prisma.message.create({
        data: {
          content,
          fileUrl: fileUrl || null,
          channelId,
          memberId: member.id,
        },
        include: {
          member: {
            include: {
              profile: true, // Lấy cả thông tin profile của người gửi
            },
          },
        },
      });

      // 3. [Task] Phát tin nhắn 'newMessage' tới tất cả client trong phòng (channel)
      const addKey = `chat:${channelId}:messages`;

      this.server.to(channelId).emit(addKey, message);
      this.logger.log(`Message sent in channel ${channelId} by user ${userId}`);

      // Thêm job vào hàng đợi để kiểm duyệt
      if (message.content) {
        await this.moderationQueue.add('checkMessage', { message });
      }
    } catch (error) {
      this.logger.error(
        `Error handling message from ${client.id}:`,
        (error as Error).message,
      );

      // Có thể emit một sự kiện lỗi về cho client
      client.emit('messageError', { message: 'Failed to send message.' });
    }
  }

  /**
   * Lắng nghe sự kiện khi một người dùng bắt đầu gõ.
   * Chỉ cần chuyển tiếp sự kiện tới những người khác.
   */
  @SubscribeMessage('startTyping')
  handleStartTyping(client: Socket, payload: { channelId: string }): void {
    if (!payload.channelId) return;

    // Phát sự kiện 'userTyping' tới TẤT CẢ client khác trong phòng
    // Gửi kèm `socket.id` để client có thể phân biệt ai đang gõ
    client.to(payload.channelId).emit('userTyping', {
      socketId: client.id,
      channelId: payload.channelId,
    });
  }

  /**
   * Lắng nghe sự kiện khi một người dùng ngừng gõ.
   */
  @SubscribeMessage('stopTyping')
  handleStopTyping(client: Socket, payload: { channelId: string }): void {
    if (!payload.channelId) return;

    // Phát sự kiện 'userStoppedTyping' tới TẤT CẢ client khác
    client.to(payload.channelId).emit('userStoppedTyping', {
      socketId: client.id,
      channelId: payload.channelId,
    });
  }

  // =======================================================
  //      LOGIC XỬ LÝ SIGNALING CHO WEBRTC VOICE CHAT
  // =======================================================

  /**
   * Lắng nghe khi một user tham gia voice channel.
   * Thông báo cho những người khác trong phòng rằng có người mới vào.
   * @param client - Socket của user.
   * @param payload - Chứa { voiceChannelId }
   */
  @SubscribeMessage('join-voice-channel')
  async handleJoinVoiceChannel(
    client: Socket,
    payload: { voiceChannelId: string },
  ): Promise<void> {
    const { voiceChannelId } = payload;
    const userId = (client as AuthenticatedSocket).data.userId;

    if (!voiceChannelId || !userId) return;

    // gửi danh sách user cũ
    client.emit('voice-channel-users', {
      channelId: voiceChannelId,
      users: getUsersInChannel(this.voiceChannelUsers, voiceChannelId),
    });

    addUserToChannel(this.voiceChannelUsers, voiceChannelId, client.id, userId);

    // Cho user tham gia "phòng" của voice channel
    await client.join(voiceChannelId);
    this.logger.log(
      `User ${userId} (${client.id}) joined voice channel: ${voiceChannelId}`,
    );

    // Thông báo cho những người khác trong phòng rằng có một user mới,
    // để họ có thể bắt đầu quá trình kết nối P2P.
    // Gửi kèm socket.id để client mới có thể tạo kết nối với từng người.
    client
      .to(voiceChannelId)
      .emit('user-joined-voice', { userId, socketId: client.id });
  }

  /**
   * Lắng nghe khi một user rời voice channel.
   * @param client - Socket của user.
   * @param payload - Chứa { voiceChannelId }
   */
  @SubscribeMessage('leave-voice-channel')
  async handleLeaveVoiceChannel(
    client: Socket,
    payload: { voiceChannelId: string },
  ): Promise<void> {
    const { voiceChannelId } = payload;
    const userId = (client as AuthenticatedSocket).data.userId;

    if (!voiceChannelId || !userId) return;

    removeUserFromChannel(
      this.voiceChannelUsers,
      payload.voiceChannelId,
      client.id,
    );

    await client.leave(voiceChannelId);
    this.logger.log(
      `User ${userId} (${client.id}) left voice channel: ${voiceChannelId}`,
    );

    // Thông báo cho những người còn lại rằng user này đã rời đi
    client
      .to(voiceChannelId)
      .emit('user-left-voice', { userId, socketId: client.id });
  }

  /**
   * Chuyển tiếp "offer" từ người gửi đến một người nhận cụ thể.
   * @param client - Socket của người gửi.
   * @param payload - Chứa { targetSocketId, offer }
   */
  @SubscribeMessage('webrtc-offer')
  handleWebrtcOffer(client: Socket, payload: WebrtcOfferPayload): void {
    this.logger.log(
      `Forwarding offer from ${client.id} to ${payload.targetSocketId}`,
    );

    // Gửi offer đến đúng người nhận, kèm theo socket.id của người gửi
    // để người nhận biết phải trả lời cho ai.
    this.server.to(payload.targetSocketId).emit('webrtc-offer', {
      senderSocketId: client.id,
      offer: payload.offer,
    });
  }

  /**
   * Chuyển tiếp "answer" từ người nhận về lại người gửi ban đầu.
   * @param client - Socket của người nhận (đang trả lời).
   * @param payload - Chứa { targetSocketId, answer }
   */
  @SubscribeMessage('webrtc-answer')
  handleWebrtcAnswer(client: Socket, payload: WebrtcAnswerPayload): void {
    this.logger.log(
      `Forwarding answer from ${client.id} to ${payload.targetSocketId}`,
    );

    // Gửi answer về lại cho người đã gửi offer
    this.server.to(payload.targetSocketId).emit('webrtc-answer', {
      senderSocketId: client.id,
      answer: payload.answer,
    });
  }

  /**
   * Chuyển tiếp "ICE candidate" giữa hai peers.
   * @param client - Socket của người gửi candidate.
   * @param payload - Chứa { targetSocketId, candidate }
   */
  @SubscribeMessage('webrtc-ice-candidate')
  handleWebrtcIceCandidate(
    client: Socket,
    payload: WebrtcIceCandidatePayload,
  ): void {
    // Gửi candidate đến peer còn lại
    this.server.to(payload.targetSocketId).emit('webrtc-ice-candidate', {
      senderSocketId: client.id,
      candidate: payload.candidate,
    });
  }

  /**
   * [SUBSCRIBER] Lắng nghe sự kiện khi một tin nhắn bị xóa bởi hệ thống kiểm duyệt.
   */
  @OnEvent('message.moderated.deleted')
  handleMessageModerated(deletedMessage: Message): void {
    // Sử dụng 'any' hoặc định nghĩa type chung
    const channelId = deletedMessage.channelId;
    const updateKey = `chat:${channelId}:messages:update`;

    this.logger.log(
      `Broadcasting moderated message update for channel: ${channelId}`,
    );
    this.server.to(channelId).emit(updateKey, deletedMessage);
  }

  // Client sẽ emit sự kiện này khi vào một trang DM
  @SubscribeMessage('joinConversation')
  async handleJoinConversation(
    client: Socket,
    payload: { conversationId: string },
  ): Promise<void> {
    const { conversationId } = payload;
    if (!conversationId || typeof conversationId !== 'string') {
      this.logger.warn(`Client ${client.id} sent invalid conversationId`);
      return;
    }

    const userId = (client as AuthenticatedSocket).data.userId;
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      this.logger.warn(`Client ${client.id} has no profile for user ${userId}`);
      return;
    }

    const conversation = await this.prisma.conversation.findUnique({
      where: {
        id: conversationId,
      },
    });
    if (
      !conversation ||
      (conversation.profileOneId !== profile.id &&
        conversation.profileTwoId !== profile.id)
    ) {
      this.logger.warn(`Unauthorized join attempt by ${client.id}`);
      return;
    }

    const roomName = `conversation:${conversationId}`;
    await client.join(roomName);
    this.logger.log(
      `Client ${client.id} joined conversation room: ${roomName}`,
    );
  }

  @SubscribeMessage('sendDirectMessage')
  async handleSendDirectMessage(
    client: Socket,
    payload: { content: string; fileUrl?: string; conversationId: string },
  ): Promise<void> {
    const { content, fileUrl, conversationId } = payload;
    const userId = (client as AuthenticatedSocket).data.userId;

    if (!userId || !conversationId) return;

    try {
      const profile = await this.prisma.profile.findUnique({
        where: { userId },
      });
      if (!profile) throw new Error('Profile not found');

      // Kiểm tra quyền
      const conversation = await this.prisma.conversation.findFirst({
        where: {
          id: conversationId,
          OR: [{ profileOneId: profile.id }, { profileTwoId: profile.id }],
        },
      });
      if (!conversation)
        throw new Error('Conversation not found or unauthorized.');

      // Tạo tin nhắn mới
      const directMessage = await this.prisma.directMessage.create({
        data: {
          content,
          fileUrl: fileUrl || null,
          conversationId,
          profileId: profile.id, // dùng profileId thay vì memberId
        },
        include: { profile: true },
      });

      // Update lastMessageAt
      await this.prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      // Emit đến room
      const roomName = `conversation:${conversationId}`;
      this.server.to(roomName).emit('newDirectMessage', directMessage);
    } catch (error: unknown) {
      if (error instanceof Error) {
        this.logger.error(`Error sending direct message: ${error.message}`);
      } else {
        this.logger.error(`Unexpected error: ${JSON.stringify(error)}`);
      }
      client.emit('messageError', {
        message: 'Failed to send direct message.',
      });
    }
  }
}
