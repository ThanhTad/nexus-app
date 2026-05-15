"use client";

import { FullServer, MemberRole, MemberWithProfile } from "@/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ServerMember } from "@/components/server/server-member";
import { usePresence } from "@/components/providers/presence-provider";

interface MemberSidebarProps {
  server: FullServer;
}

// Cấu hình linh hoạt cho Roles (Thứ tự trong mảng quyết định thứ tự hiển thị)
const ROLE_GROUPS = [
  {
    role: MemberRole.ADMIN,
    label: "Admin",
  },
  {
    role: MemberRole.MODERATOR,
    label: "Moderator",
  },
  {
    role: MemberRole.GUEST,
    label: "Online", // Đổi nhãn GUEST thành Online giống Discord
  },
];

export const MemberSidebar = ({ server }: MemberSidebarProps) => {
  // Lấy danh sách ID những người đang Online từ Socket
  const { onlineUserIds } = usePresence();

  if (!server) {
    return (
    <div className="flex h-full w-full flex-col p-4 text-primary">
        <p className="text-red-500">Failed to load members.</p>
      </div>
    );
  }

  // 1. Phân loại thành viên Online và Offline
  const onlineMembers: MemberWithProfile[] = [];
  const offlineMembers: MemberWithProfile[] = [];

  server.members.forEach((member) => {
    if (onlineUserIds.has(member.profile.userId)) {
      onlineMembers.push(member as MemberWithProfile);
    } else {
      offlineMembers.push(member as MemberWithProfile);
    }
  });

  // 2. Nhóm các thành viên Online theo Role
  const groupedOnlineMembers = ROLE_GROUPS.map((group) => ({
    ...group,
    members: onlineMembers.filter((m) => m.role === group.role),
  })).filter((group) => group.members.length > 0); // Lọc bỏ những Role không có ai online

  return (
    <div className="flex h-full w-full flex-col bg-[#f2f3f5] text-primary shadow-[inset_1px_0_0_rgb(0_0_0/0.06)] dark:bg-[var(--nexus-sidebar)] dark:shadow-[inset_1px_0_0_var(--nexus-border)]">
      {/* Header Sidebar */}
      <div className="z-10 border-b border-zinc-300/70 px-3 py-3 dark:border-white/10">
        <h2 className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Members — {server.members.length}
        </h2>
      </div>

      <ScrollArea className="flex-1 px-2.5 py-3">
        {/* Render danh sách ONLINE theo từng Role */}
        {groupedOnlineMembers.map((group) => (
          <div key={group.role} className="mb-5">
            <p className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              {group.label} — {group.members.length}
            </p>
            <div className="space-y-0.5">
              {group.members.map((member) => (
                <ServerMember key={member.id} member={member} server={server} />
              ))}
            </div>
          </div>
        ))}

        {/* Render danh sách OFFLINE (Gộp chung tất cả roles) */}
        {offlineMembers.length > 0 && (
          <div className="mb-6">
            <p className="mb-1.5 px-1 text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-500">
              Offline — {offlineMembers.length}
            </p>
            <div className="space-y-0.5 opacity-70">
              {offlineMembers.map((member) => (
                <ServerMember key={member.id} member={member} server={server} />
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};
