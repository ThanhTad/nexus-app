import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Member } from '@prisma/client';
import { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';

// Thêm 'member' vào Request object để TypeScript nhận diện
declare module 'express-serve-static-core' {
  interface Request {
    member?: Member;
  }
}

@Injectable()
export class ServiceMemberGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const userId = request.auth?.sub;
    const serverId = request.params?.serverId;

    if (!userId || !serverId) {
      throw new UnauthorizedException('User or Server ID is missing');
    }

    // Tìm profileId của người dùng hiện tại
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new ForbiddenException('Profile not found for the current user');
    }

    // Kiểm tra xem profile này có phải là thành viên của server không
    const member = await this.prisma.member.findFirst({
      where: {
        serverId,
        profileId: profile.id,
      },
    });
    if (!member) {
      throw new ForbiddenException('You are not a member of this server');
    }

    // (Rất hữu ích) Gắn thông tin thành viên vào request
    // để các bước sau (controller, RoleGuard) có thể sử dụng mà không cần truy vấn lại
    request.member = member;

    return true;
  }
}
