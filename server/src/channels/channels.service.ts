import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateChannelDto } from './dto/create-channel.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { Member } from '@prisma/client';

@Injectable()
export class ChannelsService {
  constructor(private prisma: PrismaService) {}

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

    const server = await this.prisma.server.update({
      where: {
        id: serverId,
      },
      data: {
        channels: {
          create: {
            profileId: member.profileId,
            name,
            type,
          },
        },
      },
    });
    return server;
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

    if (!channels) {
      throw new NotFoundException('No channels found for this server.');
    }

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

  // Chúng ta sẽ bỏ các hàm findOne, update, remove mặc định vì chúng cần logic phức tạp hơn
  // (ví dụ: update/delete channel trong một server cụ thể)
}
