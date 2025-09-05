import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class MembersService {
  constructor(private prisma: PrismaService) {}

  /**
   * Lấy thông tin thành viên của người dùng hiện tại trong một server cụ thể.
   * @param serverId - ID của server cần kiểm tra.
   * @param userId - ID của người dùng hiện tại (từ Clerk token).
   */
  async findMyMemberProfile(serverId: string, userId: string) {
    // 1. Tìm profile của người dùng dựa trên userId từ Clerk.
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Current user profile not found.');
    }

    // 2. Dựa vào profileId và serverId, tìm bản ghi Member tương ứng.
    // Chúng ta include cả thông tin profile để frontend có thể sử dụng.
    const member = await this.prisma.member.findFirst({
      where: {
        serverId: serverId,
        profileId: profile.id,
      },
      include: {
        profile: true, // Trả về cả thông tin profile của thành viên này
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
    const server = await this.prisma.server.findUnique({
      where: {
        id: serverId,
        members: {
          some: {
            profileId: initiatorProfileId,
            role: MemberRole.ADMIN,
          },
        },
      },
      include: {
        members: true,
      },
    });

    if (!server)
      throw new ForbiddenException('Access denied or Server not found.');

    const targetMember = server.members.find((m) => m.id === memberId);
    if (server.profileId === targetMember?.profileId) {
      throw new ForbiddenException(
        'Cannot change the role of the server owner.',
      );
    }

    const updateServer = await this.prisma.server.update({
      where: {
        id: serverId,
      },
      data: {
        members: {
          update: {
            where: {
              id: memberId,
            },
            data: {
              role: newRole,
            },
          },
        },
      },
      include: {
        members: {
          include: {
            profile: true,
          },
        },
      },
    });

    return updateServer;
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
    const server = await this.prisma.server.findUnique({
      where: {
        id: serverId,
        members: {
          some: {
            profileId: initiatorProfileId,
            role: MemberRole.ADMIN,
          },
        },
      },
      include: {
        members: true,
      },
    });
    if (!server) {
      throw new ForbiddenException('Access Denied or Server not found.');
    }

    const targetMember = server.members.find((m) => m.id === memberId);
    if (server.profileId === targetMember?.profileId) {
      throw new ForbiddenException('Cannot kick the server owner.');
    }

    const updateServer = await this.prisma.server.update({
      where: {
        id: serverId,
      },
      data: {
        members: {
          delete: {
            id: memberId,
          },
        },
      },
      include: {
        members: {
          include: {
            profile: true,
          },
        },
      },
    });
    return updateServer;
  }
}
