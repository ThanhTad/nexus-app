// client/src/components/member/member-sidebar.tsx

import { MemberRole } from "@/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

// Import các hàm API client
import { getServerDetailsSC } from "@/lib/api/server/servers";

// Component con đã tạo từ trước
import { ServerMember } from "@/components/server/server-member";

interface MemberSidebarProps {
  serverId: string;
}

export const MemberSidebar = async ({ serverId }: MemberSidebarProps) => {
  const server = await getServerDetailsSC(serverId);

  if (!server) {
    return (
      <div className="flex flex-col h-full text-primary w-full p-4">
        <p className="text-red-500">Failed to load members.</p>
      </div>
    );
  }

  // Phân loại thành viên theo vai trò
  const admins = server.members.filter((m) => m.role === MemberRole.ADMIN);
  const moderators = server.members.filter(
    (m) => m.role === MemberRole.MODERATOR
  );
  const guests = server.members.filter((m) => m.role === MemberRole.GUEST);

  return (
    <div className="flex flex-col h-full text-primary w-full dark:bg-[#2B2D31] bg-[#F2F3F5]">
      <div className="p-3">
        <h2 className="text-md font-semibold mb-2">
          Members - {server.members.length}
        </h2>
      </div>
      <ScrollArea className="flex-1 px-2">
        {/* Hiển thị thành viên */}
        {!!admins.length && (
          <div className="mb-2">
            <p className="text-xs uppercase font-semibold text-zinc-500 dark:text-zinc-400">
              Admins — {admins.length}
            </p>
            {admins.map((member) => (
              <ServerMember key={member.id} member={member} server={server} />
            ))}
          </div>
        )}
        <Separator className="my-2" />
        {!!moderators.length && (
          <div className="mb-2">
            <p className="text-xs uppercase font-semibold text-zinc-500 dark:text-zinc-400">
              Moderators — {moderators.length}
            </p>
            {moderators.map((member) => (
              <ServerMember key={member.id} member={member} server={server} />
            ))}
          </div>
        )}
        <Separator className="my-2" />
        {!!guests.length && (
          <div className="mb-2">
            <p className="text-xs uppercase font-semibold text-zinc-500 dark:text-zinc-400">
              Guests — {guests.length}
            </p>
            {guests.map((member) => (
              <ServerMember key={member.id} member={member} server={server} />
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
};
