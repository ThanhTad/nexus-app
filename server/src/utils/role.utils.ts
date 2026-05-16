import { MemberRole } from '@prisma/client';

export const isModerationRole = (role: MemberRole): boolean => {
    return role === MemberRole.ADMIN || role === MemberRole.MODERATOR;
};