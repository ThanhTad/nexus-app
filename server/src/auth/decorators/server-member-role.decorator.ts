import { UseGuards, applyDecorators } from '@nestjs/common';
import { MemberRole } from '@prisma/client';
import { Roles } from './roles.decorator';
import { ServerMemberGuard } from '../guards/server-member.guard';
import { RoleGuard } from '../guards/role.guard';

/**
 * Decorator gom nhóm:
 * 1. Kiểm tra user có phải là member của server không (ServerMemberGuard).
 * 2. (Optional) Kiểm tra role của member có nằm trong danh sách cho phép không (RoleGuard).
 */
export function RequireServerRole(...roles: MemberRole[]) {
    if (roles.length > 0) {
        return applyDecorators(
            Roles(...roles),
            UseGuards(ServerMemberGuard, RoleGuard),
        );
    }

    return applyDecorators(UseGuards(ServerMemberGuard));
}