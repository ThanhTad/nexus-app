import { verifyToken } from '@clerk/backend';
import { Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { PrismaService } from 'src/prisma/prisma.service';
import { ClerkClaims } from 'src/types/clerk';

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
  private readonly logger = new Logger(ChatGateway.name);

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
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
        // Gửi thông báo user đã offline
        this.server.emit(
          'updateOnlineUsers',
          Array.from(this.userConnections.keys()),
        );
      } else {
        // Nếu không, chỉ cần giảm số kết nối đi 1
        this.userConnections.set(userId, currentConnections - 1);
      }
      this.logger.log(
        `Client disconnected: ${client.id}, UserID: ${userId}. Remaining connections: ${this.userConnections.get(userId) || 0}`,
      );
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
}
