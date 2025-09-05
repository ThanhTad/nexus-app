import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Member } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';

// Thêm vào Request object để TypeScript nhận diện
declare module 'express-serve-static-core' {
  interface Request {
    memberInServer?: Member;
  }
}

@Injectable()
export class ChannelMemberGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const userId = request.auth?.sub;
    const channelId = request.params?.channelId;

    if (!userId || !channelId) {
      return false;
    }

    // 1. Tìm profile của user
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) {
      throw new ForbiddenException('Profile not found.');
    }

    // 2. Tìm channel và server chứa nó
    const channel = await this.prisma.channel.findUnique({
      where: {
        id: channelId,
      },
      select: { serverId: true },
    });
    if (!channel) {
      throw new ForbiddenException('Channel not found.');
    }

    // 3. Kiểm tra xem profile có phải là thành viên của server đó không
    const member = await this.prisma.member.findFirst({
      where: {
        serverId: channel.serverId,
        profileId: profile.id,
      },
    });
    if (!member) {
      throw new ForbiddenException(
        'You are not a member of the server containing this channel.',
      );
    }

    // Gắn thông tin cần thiết vào request để có thể dùng sau này (tùy chọn)
    request.memberInServer = member;

    return true;
  }
}
