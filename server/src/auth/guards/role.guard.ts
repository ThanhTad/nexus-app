import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { MemberRole } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { Request } from 'express';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Lấy các vai trò được yêu cầu từ metadata của decorator @Roles
    const requiredRoles = this.reflector.getAllAndOverride<MemberRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    // Nếu không có vai trò nào được yêu cầu, cho phép truy cập
    if (!requiredRoles) {
      return true;
    }

    // Lấy thông tin thành viên từ request
    // (Thông tin này đã được ServerMemberGuard gắn vào trước đó)
    const request = context.switchToHttp().getRequest<Request>();
    const member = request.member;

    if (!member) {
      throw new ForbiddenException(
        'Member context is missing. Ensure ServerMemberGuard runs first.',
      );
    }

    // Kiểm tra xem vai trò của thành viên có nằm trong danh sách yêu cầu không
    const hasPermission = requiredRoles.some((role) => member.role === role);

    if (!hasPermission) {
      throw new ForbiddenException(
        `You do not have the required role. Required: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
