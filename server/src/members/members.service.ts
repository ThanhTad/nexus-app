import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole, Prisma } from '@prisma/client';
import type { RedisClientType } from 'redis';
import { PrismaService } from 'src/prisma/prisma.service';
import { REDIS_CLIENT } from 'src/redis/redis.constants';

@Injectable()
export class MembersService {
  constructor(
    private prisma: PrismaService,
    @Inject(REDIS_CLIENT) private redisClient: RedisClientType,
  ) {}

  /**
   * Lấy thông tin thành viên của người dùng hiện tại trong một server cụ thể.
   * @param serverId - ID của server cần kiểm tra.
   * @param userId - ID của người dùng hiện tại (từ Clerk token).
   */
  async findMyMemberProfile(serverId: string, userId: string) {
    const member = await this.prisma.member.findFirst({
      where: {
        serverId: serverId,
        profile: {
          userId: userId,
        },
      },
      include: {
        profile: true,
      },
    });

    if (!member) {
      throw new NotFoundException(
        `Member profile not found in server ${serverId}.`,
      );
    }

    return member;
  }

  /**
   * Thay đổi vai trò của một thành viên.
   * @param serverId - ID của server
   * @param memberId - ID của thành viên cần thay đổi
   * @param newRole - Vai trò mới (GUEST hoặc MODERATOR)
   * @param initiatorProfileId - profileId của người thực hiện hành động (ADMIN)
   */
  async changeRole(
    serverId: string,
    memberId: string,
    newRole: MemberRole,
    initiatorProfileId: string,
  ) {
    try {
      const updatedServer = await this.prisma.server.update({
        where: {
          id: serverId,
          members: {
            some: {
              profileId: initiatorProfileId,
              role: MemberRole.ADMIN,
            },
          },
        },
        data: {
          members: {
            update: {
              where: {
                id: memberId,
                profileId: {
                  not: initiatorProfileId,
                },
              },
              data: {
                role: newRole,
              },
            },
          },
        },
        include: {
          members: {
            include: { profile: true },
            orderBy: { role: 'asc' },
          },
        },
      });

      return updatedServer;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Server not found, or you do not have permission to change this member’s role.',
          );
        }
      }
      throw new ForbiddenException('You cannot change this member’s role.');
    }
  }

  /**
   * Kick một thành viên ra khỏi server.
   * @param serverId - ID của server
   * @param memberId - ID của thành viên cần kick
   * @param initiatorProfileId - profileId của người thực hiện hành động (ADMIN)
   */
  async kickMember(
    serverId: string,
    memberId: string,
    initiatorProfileId: string,
  ) {
    try {
      const targetMember = await this.prisma.member.findUnique({
        where: { id: memberId },
        select: { profileId: true },
      });

      const updatedServer = await this.prisma.server.update({
        where: {
          id: serverId,
          members: {
            some: {
              profileId: initiatorProfileId,
              role: MemberRole.ADMIN,
            },
          },
        },
        data: {
          members: {
            delete: {
              id: memberId,
              profileId: {
                not: initiatorProfileId,
              },
            },
          },
        },
        include: {
          members: {
            include: { profile: true },
            orderBy: { role: 'asc' },
          },
        },
      });

      if (targetMember) {
        const cacheKey = `member:${targetMember.profileId}:${serverId}`;
        await this.redisClient.del(cacheKey);
      }

      return updatedServer;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2025') {
          throw new NotFoundException(
            'Server not found, or you do not have permission to remove this member.',
          );
        }
      }
      throw new ForbiddenException('You cannot remove this member.');
    }
  }
}
