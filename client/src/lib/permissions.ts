import { Member, MemberRole } from "@/types";

export const canManageMember = (current: Member, target: Member) => {
  if (current.profileId === target.profileId) return false; // Không tự quản lý mình

  // Admin có toàn quyền
  if (current.role === MemberRole.ADMIN) return true;

  // Moderator có thể quản lý Guest
  if (
    current.role === MemberRole.MODERATOR &&
    target.role === MemberRole.GUEST
  ) {
    return true;
  }

  return false;
};
