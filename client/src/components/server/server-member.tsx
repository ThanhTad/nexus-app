"use client";

import { Member, Profile, Server, MemberRole } from "@/types";
import {
  ShieldAlert,
  ShieldCheck,
  MoreVertical,
  Gavel,
  Loader2,
  Check,
  ShieldQuestion,
  Shield,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/user-avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuTrigger,
  DropdownMenuSubTrigger,
} from "@/components/ui/dropdown-menu";
import { useCurrentMember } from "../providers/member-provider";
import { useState } from "react";
import { useApiClient } from "@/hooks/use-api-client";
import { changeMemberRole, kickMember } from "@/lib/api/client/servers";
import { canManageMember } from "@/lib/permissions";
import { toast } from "sonner";

interface ServerMemberProps {
  member: Member & { profile: Profile };
  server: Server;
}

const roleIconMap = {
  [MemberRole.GUEST]: null,
  [MemberRole.MODERATOR]: (
    <ShieldCheck className="h-4 w-4 ml-2 text-indigo-500" />
  ),
  [MemberRole.ADMIN]: <ShieldAlert className="h-4 w-4 text-rose-500" />,
};

export const ServerMember = ({ member, server }: ServerMemberProps) => {
  const params = useParams();
  const router = useRouter();
  const apiClient = useApiClient();
  const { member: currentMember } = useCurrentMember();

  const [loadingId, setLoadingId] = useState("");
  const [optimisticRole, setOptimisticRole] = useState(member.role);

  if (!currentMember) return null;

  const icon = roleIconMap[optimisticRole];

  const onClick = () => {
    if (member.profileId === currentMember.profileId) {
      return;
    }
    router.push(`/servers/${params?.serverId}/conversations/${member.id}`);
  };

  const onRoleChange = async (role: MemberRole) => {
    setLoadingId(member.id);
    setOptimisticRole(role);
    try {
      await changeMemberRole(apiClient, server.id, member.id, role);
      toast.success(`${member.profile.name}'s role has been updated.`);
    } catch (error) {
      console.error(error);
      setOptimisticRole(member.role);
      toast.error("Failed to update member role.");
    } finally {
      setLoadingId("");
    }
  };

  const onKick = async () => {
    setLoadingId(member.id);
    try {
      await kickMember(apiClient, server.id, member.id);
      toast.success(`${member.profile.name} has been kicked from the server.`);
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Failed to kick member.");
    } finally {
      setLoadingId("");
    }
  };

  const canManage = canManageMember(currentMember, member);

  return (
    <div className="group px-2 py-2 rounded-md flex items-center gap-x-2 w-full hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 transition mb-1 relative">
      <button onClick={onClick} className="flex items-center gap-x-2 w-full">
        <UserAvatar
          src={member.profile.imageUrl}
          className="h-8 w-8 md:h-8 md:w-8"
          userId={member.profile.userId}
        />
        <p
          className={cn(
            "font-semibold text-sm text-zinc-500 group-hover:text-zinc-600 dark:text-zinc-400 dark:group-hover:text-zinc-300 transition",
            params?.memberId === member.id &&
              "text-primary dark:text-zinc-200 dark:group-hover:text-white"
          )}
        >
          {member.profile.name}
        </p>
        {icon}
      </button>

      {/* Menu quản lý */}
      {canManage && loadingId !== member.id && (
        <div className="hidden group-hover:block ml-auto">
          <DropdownMenu>
            <DropdownMenuTrigger>
              <MoreVertical className="h-4 w-4 text-zinc-500" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="left">
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="flex items-center">
                  <ShieldQuestion className="w-4 h-4 mr-2" />
                  <span>Role</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent>
                    <DropdownMenuItem
                      onClick={() => onRoleChange(MemberRole.GUEST)}
                    >
                      <Shield className="h-4 w-4 mr-2" />
                      Guest
                      {optimisticRole === MemberRole.GUEST && (
                        <Check className="h-4 w-4 ml-auto" />
                      )}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => onRoleChange(MemberRole.MODERATOR)}
                    >
                      <ShieldCheck className="h-4 w-4 mr-2" />
                      Moderator
                      {optimisticRole === MemberRole.MODERATOR && (
                        <Check className="h-4 w-4 ml-auto" />
                      )}
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuPortal>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onKick}>
                <Gavel className="h-4 w-4 mr-2" />
                Kick {member.profile.name}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {loadingId === member.id && (
        <Loader2 className="animate-spin text-zinc-500 ml-auto w-4 h-4" />
      )}
    </div>
  );
};
