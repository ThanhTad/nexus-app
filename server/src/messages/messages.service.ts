import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole, Prisma, Profile } from '@prisma/client';
import { ChannelChatGateway } from 'src/gateways/channel-chat.gateway';
import { PrismaService } from 'src/prisma/prisma.service';

const MODERATION_ROLES = new Set<MemberRole>([
  MemberRole.ADMIN,
  MemberRole.MODERATOR,
]);

@Injectable()
export class MessagesService {
  constructor(
    private prisma: PrismaService,
    private chatGateway: ChannelChatGateway,
  ) {}

  /**
   * Lấy tin nhắn của một channel với phân trang dựa trên con trỏ.
   * @param channelId - ID của channel
   * @param batchSize - Số lượng tin nhắn cần lấy
   * @param cursor - ID của tin nhắn cuối cùng đã được tải (để tải các tin nhắn cũ hơn)
   */
  async findMessageWithCursor(
    channelId: string,
    profile: Profile,
    batchSize: number,
    cursor?: string,
  ) {
    if (profile) {
      const channel = await this.prisma.channel.findUnique({
        where: { id: channelId },
        select: { id: true, serverId: true },
      });

      if (!channel) {
        throw new NotFoundException('Channel not found');
      }

      const member = await this.prisma.member.findFirst({
        where: {
          serverId: channel.serverId,
          profileId: profile.id,
        },
        select: { id: true }, // Chỉ cần biết member tồn tại
      });

      if (!member) {
        throw new ForbiddenException(
          'You do not have permission to view messages in this channel',
        );
      }
    }

    const queryOptions: Prisma.MessageFindManyArgs = {
      take: batchSize,
      where: { channelId },
      include: {
        member: {
          include: { profile: true },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    };
    if (cursor) {
      queryOptions.cursor = { id: cursor };
      queryOptions.skip = 1;
    }

    const messages = await this.prisma.message.findMany(queryOptions);

    let nextCursor: string | null = null;
    if (messages.length === batchSize) {
      nextCursor = messages[messages.length - 1].id;
    }

    return { items: messages, nextCursor };
  }

  async updateMessage(messageId: string, content: string, profile: Profile) {
    if (!content?.trim()) {
      throw new BadRequestException('Message content cannot be empty');
    }

    // Check message exists and ownership
    const message = await this.prisma.message.findFirst({
      where: { id: messageId, deleted: false },
      select: {
        id: true,
        channelId: true,
        member: { select: { profileId: true } },
      },
    });

    if (!message) {
      throw new NotFoundException('Message not found or has been deleted');
    }

    if (message.member.profileId !== profile.id) {
      throw new ForbiddenException('You cannot edit this message');
    }

    // Update message
    const updatedMessage = await this.prisma.message.update({
      where: { id: messageId },
      data: { content },
      include: { member: { include: { profile: true } } },
    });

    // Emit event
    const updateKey = `chat:${updatedMessage.channelId}:messages:update`;
    this.chatGateway.server
      .to(updatedMessage.channelId)
      .emit(updateKey, updatedMessage);

    return updatedMessage;
  }

  async deleteMessage(messageId: string, profile: Profile) {
    // Check message exists and get serverId
    const message = await this.prisma.message.findUnique({
      where: { id: messageId, deleted: false },
      select: {
        id: true,
        channelId: true,
        member: { select: { profileId: true } },
        channel: { select: { serverId: true } },
      },
    });

    if (!message) {
      throw new NotFoundException('Message not found or has been deleted');
    }

    // Check membership
    const currentUserMember = await this.prisma.member.findFirst({
      where: {
        serverId: message.channel.serverId,
        profileId: profile.id,
      },
      select: { role: true },
    });

    if (!currentUserMember) {
      throw new ForbiddenException('You are not a member of this server');
    }

    // Check permissions
    const isOwner = message.member.profileId === profile.id;
    const isAdminOrMod = MODERATION_ROLES.has(currentUserMember.role);

    if (!isOwner && !isAdminOrMod) {
      throw new ForbiddenException('You cannot delete this message');
    }

    // Soft delete
    const deletedMessage = await this.prisma.message.update({
      where: { id: messageId },
      data: {
        deleted: true,
        content: 'This message has been deleted.',
        fileUrl: null,
      },
      include: { member: { include: { profile: true } } },
    });

    // Emit event
    const updateKey = `chat:${deletedMessage.channelId}:messages:update`;
    this.chatGateway.server
      .to(deletedMessage.channelId)
      .emit(updateKey, deletedMessage);

    return deletedMessage;
  }
}
