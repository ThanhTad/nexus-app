import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole, Message, Profile } from '@prisma/client';
import { ChatGateway } from 'src/chat/chat.gateway';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class MessagesService {
  constructor(
    private prisma: PrismaService,
    private chatGateway: ChatGateway,
  ) {}
  /**
   * Lấy tin nhắn của một channel với phân trang dựa trên con trỏ.
   * @param channelId - ID của channel
   * @param batchSize - Số lượng tin nhắn cần lấy
   * @param cursor - ID của tin nhắn cuối cùng đã được tải (để tải các tin nhắn cũ hơn)
   */
  async findMessageWithCursor(
    channelId: string,
    batchSize: number,
    cursor?: string,
  ) {
    let messages: Message[];

    if (cursor) {
      // Nếu có cursor, lấy 'batchSize' tin nhắn CŨ HƠN tin nhắn có ID là cursor
      messages = await this.prisma.message.findMany({
        take: batchSize,
        skip: 1, // Bỏ qua chính tin nhắn cursor
        cursor: {
          id: cursor,
        },
        where: {
          channelId,
        },
        include: {
          member: {
            include: {
              profile: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc', // Sắp xếp từ mới nhất đến cũ nhất để tìm
        },
      });
    } else {
      // Nếu không có cursor (lần tải đầu tiên), lấy 'batchSize' tin nhắn mới nhất
      messages = await this.prisma.message.findMany({
        take: batchSize,
        where: {
          channelId,
        },
        include: {
          member: {
            include: {
              profile: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      });
    }

    let nextCursor: string | null = null;

    // Nếu số lượng tin nhắn lấy được bằng với batchSize, có khả năng còn tin nhắn cũ hơn
    if (messages.length === batchSize) {
      nextCursor = messages[batchSize - 1].id;
    }

    return { items: messages, nextCursor };
  }

  async updateMessage(
    messageId: string,
    content: string,
    profile: Profile,
    serverId: string,
    channelId: string,
  ) {
    // 1. Tìm tin nhắn và kiểm tra sự tồn tại
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        channelId,
      },
      include: {
        member: true,
      },
    });
    if (!message || message.deleted) {
      throw new NotFoundException('Message not found');
    }

    // 2. Kiểm tra quyền: Chỉ chủ tin nhắn mới được sửa
    const isOwner = message.member.profileId === profile.id;
    if (!isOwner) {
      throw new ForbiddenException('You cannot edit this message');
    }

    // 3. Cập nhật tin nhắn
    const updatedMessage = await this.prisma.message.update({
      where: {
        id: messageId,
      },
      data: {
        content,
      },
      include: {
        member: { include: { profile: true } },
      },
    });

    // 4. Phát sự kiện socket
    const updateKey = `chat:${channelId}:messages:update`;
    this.chatGateway.server.to(channelId).emit(updateKey, updatedMessage);

    return updatedMessage;
  }

  async deleteMessage(
    messageId: string,
    profile: Profile,
    serverId: string,
    channelId: string,
  ) {
    // 1. Tìm tin nhắn và kiểm tra
    const message = await this.prisma.message.findFirst({
      where: {
        id: messageId,
        channelId,
      },
      include: {
        member: true,
      },
    });
    if (!message || message.deleted) {
      throw new NotFoundException('Message not found');
    }

    // 2. Kiểm tra quyền: Chủ tin nhắn, Mod, hoặc Admin
    const member = await this.prisma.member.findFirst({
      where: {
        serverId,
        profileId: profile.id,
      },
    });
    if (!member) {
      throw new ForbiddenException('You are not a member of this server');
    }

    const isOwner = message.member.profileId === profile.id;
    const isAdmin = member.role === MemberRole.ADMIN;
    const isModerator = member.role === MemberRole.MODERATOR;
    const canDelete = isOwner || isAdmin || isModerator;
    if (!canDelete) {
      throw new ForbiddenException('You cannot delete this message');
    }

    // 3. Xóa mềm tin nhắn
    const deletedMessage = await this.prisma.message.update({
      where: {
        id: messageId,
      },
      data: {
        deleted: true,
        content: 'This message has been deleted.',
        fileUrl: null,
      },
      include: {
        member: {
          include: {
            profile: true,
          },
        },
      },
    });

    // 4. Phát sự kiện socket
    const updateKey = `chat:${channelId}:messages:update`;
    this.chatGateway.server.to(channelId).emit(updateKey, deletedMessage);

    return deletedMessage;
  }
}
