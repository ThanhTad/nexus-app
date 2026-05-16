import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateChannelDto } from './dto/create-channel.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Member } from '@prisma/client';
import { UpdateChannelDto } from './dto/update-channel.dto';
import { isModerationRole } from 'src/utils/role.utils';

@Injectable()
export class ChannelsService {
  constructor(private prisma: PrismaService) { }

  /**
   * API 1: Tạo một Channel mới trong một Server
   * @param serverId ID của Server
   * @param createChannelDto DTO chứa name và type
   * @param member Thông tin thành viên của người tạo (đã được xác thực quyền)
   */
  async create(
    serverId: string,
    createChannelDto: CreateChannelDto,
    member: Member,
  ) {
    const { name, type } = createChannelDto;

    const channel = await this.prisma.channel.create({
      data: {
        serverId,
        profileId: member.profileId,
        name,
        type,
      },
    });

    return channel;
  }

  /**
   * API 2: Lấy danh sách tất cả các Channel của một Server
   * @param serverId ID của Server
   */
  async findAllForServer(serverId: string) {
    const channels = await this.prisma.channel.findMany({
      where: {
        serverId: serverId,
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return channels;
  }

  /**
   * Phương thức mới: Tìm một channel cụ thể trong một server.
   * @param channelId ID của channel cần tìm.
   * @param serverId ID của server chứa channel đó.
   */
  async findOne(channelId: string, serverId: string) {
    const channel = await this.prisma.channel.findFirst({
      where: {
        id: channelId,
        serverId: serverId, // Đảm bảo channel thuộc đúng server
      },
    });

    if (!channel) {
      throw new NotFoundException(
        `Channel with ID ${channelId} not found in this server.`,
      );
    }

    return channel;
  }

  /**
   * Phương thức mới: Cập nhật channel cụ thể trong server
   * @param serverId
   * @param channelId
   * @param updateChannelDto
   * @param member
   */
  async update(
    serverId: string,
    channelId: string,
    updateChannelDto: UpdateChannelDto,
    member: Member,
  ) {
    if (updateChannelDto.name === 'general') {
      throw new ForbiddenException('Cannot rename the "general" channel. ');
    }

    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, serverId },
    });

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }

    const isAdminOrMod = isModerationRole(member.role);
    const isOwner = channel.profileId === member.profileId;

    if (!isOwner && !isAdminOrMod) {
      throw new ForbiddenException('You do not have permission to update this channel');
    }

    return await this.prisma.server.update({
      where: {
        id: serverId
      },
      data: {
        channels: {
          update: {
            where: {
              id: channelId,
              NOT: { name: 'general' },
            },
            data: {
              name: updateChannelDto.name,
              type: updateChannelDto.type,
            },
          },
        },
      },
    });
  }

  /**
   *Phương thức xóa một channel cụ thể trong một server
   * @param serverId
   * @param channelId
   * @param member
   */
  async delete(serverId: string, channelId: string, member: Member) {
    const channel = await this.prisma.channel.findFirst({
      where: { id: channelId, serverId },
    });

    if (!channel) {
      throw new NotFoundException('Channel not found');
    }

    if (channel.name === 'general') {
      throw new ForbiddenException('Cannot delete the "general" channel.');
    }

    const isAdminOrMod = isModerationRole(member.role);
    const isOwner = channel.profileId === member.profileId;

    if (!isAdminOrMod && !isOwner) {
      throw new ForbiddenException('You do not have permission to delete this channel.');
    }

    return await this.prisma.server.update({
      where: {
        id: serverId,
      },
      data: {
        channels: {
          delete: {
            id: channelId,
            NOT: { name: 'general' },
          },
        },
      },
    });
  }
}
