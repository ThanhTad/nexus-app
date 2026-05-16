import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateServerDto } from './dto/create-server.dto';
import { PrismaService } from 'src/prisma/prisma.service';
import { v4 as uuidv4 } from 'uuid';
import { MemberRole, Prisma } from '@prisma/client';
import { REDIS_CLIENT } from 'src/redis/redis.constants';
import type { RedisClientType } from 'redis';

@Injectable()
export class ServersService {
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
  ) { }

  private async getProfileOrThrow(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new UnauthorizedException('Profile not found');
    }
    return profile;
  }

  /**
   * API 1: Tạo một Server mới
   * Người tạo sẽ tự động trở thành ADMIN của server đó.
   * @param createServerDto - DTO chứa 'name' và 'imageUrl'
   * @param userId - ID của người dùng tạo server (từ Clerk)
   */
  async create(createServerDto: CreateServerDto, userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    const newServer = this.prisma.server.create({
      data: {
        profileId: profile.id,
        name: createServerDto.name,
        imageUrl: createServerDto.imageUrl,
        inviteCode: uuidv4(),
        // Tự động tạo một channel 'general'
        channels: {
          create: [{ name: 'general', profileId: profile.id }],
        },

        // Tự động thêm người tạo vào làm thành viên với vai trò ADMIN
        members: {
          create: [{ profileId: profile.id, role: MemberRole.ADMIN }],
        },
      },
    });
    return newServer;
  }

  /**
   * API 2: Lấy danh sách Server mà người dùng là thành viên
   * @param userId - ID của người dùng (từ Clerk)
   */
  async findUserServer(userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    const server = this.prisma.server.findMany({
      where: {
        members: {
          some: {
            profileId: profile.id,
          },
        },
      },
    });

    return server;
  }

  /**
   * API 3: Tạo (cập nhật) một link mời mới cho Server
   * Chỉ ADMIN hoặc MODERATOR mới có thể làm điều này (sẽ thêm quyền hạn sau)
   * @param serverId - ID của server
   * @param userId - ID của người dùng yêu cầu
   */
  async updateInviteCode(serverId: string, userId: string) {
    const profile = await this.getProfileOrThrow(userId);
    try {
      const server = await this.prisma.server.update({
        where: {
          id: serverId,
          members: {
            some: {
              profileId: profile.id,
              role: {
                in: [MemberRole.ADMIN, MemberRole.MODERATOR],
              },
            },
          },
        },
        data: {
          inviteCode: uuidv4(),
        },
      });

      return server;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Server not found or you do not have permission to update it.',
          );
        }
      }
      throw error;
    }
  }

  /**
   * API 4: Tham gia một Server bằng link mời
   * @param inviteCode - Mã mời
   * @param userId - ID của người dùng tham gia
   */
  async joinServerByInvite(inviteCode: string, userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    // Sử dụng Prisma Transaction để tránh Race Condition
    return await this.prisma.$transaction(async (tx) => {
      const server = await tx.server.findUnique({
        where: {
          inviteCode: inviteCode,
        },
        include: {
          members: {
            where: {
              profileId: profile.id,
            },
          },
        },
      });

      if (!server) {
        throw new NotFoundException(
          'Server not found or invalid invite code',
        );
      }

      // Nếu đã là thành viên thì trả về luôn
      if (server.members.length > 0) {
        return server;
      }

      // Tạo member mới trong transaction
      try {
        const updateServer = await tx.server.update({
          where: {
            id: server.id,
          },
          data: {
            members: {
              create: {
                profileId: profile.id,
                role: MemberRole.GUEST,
              },
            },
          },
        });

        return updateServer;
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          return server;
        }
        throw error;
      }
    });
  }

  /**
   * Lấy thông tin chi tiết của một server,
   * bao gồm cả kênh và thành viên.
   * @param serverId - ID của server
   * @param userId - ID của người dùng yêu cầu (để kiểm tra quyền)
   */
  async findOne(serverId: string, userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    const server = await this.prisma.server.findUnique({
      where: {
        id: serverId,
        members: {
          some: {
            profileId: profile.id,
          },
        },
      },
      include: {
        channels: {
          orderBy: {
            createdAt: 'asc',
          },
        },
        members: {
          include: {
            profile: true,
          },
          orderBy: {
            role: 'asc',
          },
        },
      },
    });

    if (!server) {
      throw new NotFoundException(
        'Server not found or you do not have permission.',
      );
    }
    return server;
  }

  async delete(serverId: string, userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    try {
      const server = await this.prisma.server.delete({
        where: { id: serverId, profileId: profile.id },
      });

      return server;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code == 'P2025') {
          throw new ForbiddenException(
            'Server not found or you are not the owner of this server',
          );
        }
      }

      throw error;
    }
  }

  async leaveServer(serverId: string, userId: string) {
    const profile = await this.getProfileOrThrow(userId);

    try {
      const server = await this.prisma.server.findUnique({
        where: { id: serverId },
      });

      if (!server) {
        throw new NotFoundException('Server not found');
      }

      if (server.profileId == profile.id) {
        throw new BadRequestException(
          'You cannot leave your own server. You must delete it instead.',
        );
      }

      const cacheKey = `member:${profile.id}:${serverId}`;
      await this.redisClient.del(cacheKey);

      const updatedServer = await this.prisma.server.update({
        where: { id: serverId, members: { some: { profileId: profile.id } } },
        data: { members: { deleteMany: { profileId: profile.id } } },
      });

      return updatedServer;
    } catch (error) {
      throw error;
    }
  }
}
