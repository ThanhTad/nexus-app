"use client";

import { Member, MemberWithProfile, Profile, Server, MemberRole } from "@/types";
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
import { createConversation } from "@/lib/api/client/conversations";
import { changeMemberRole, kickMember } from "@/lib/api/client/servers";
import { canManageMember } from "@/lib/permissions";
import { toast } from "sonner";

interface ServerMemberProps {
  currentMember?: MemberWithProfile;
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

const roleColorMap = {
  [MemberRole.GUEST]: "text-zinc-500 group-hover:text-zinc-600 dark:text-zinc-400 dark:group-hover:text-zinc-300",
  [MemberRole.MODERATOR]: "text-indigo-500 dark:text-indigo-400",
  [MemberRole.ADMIN]: "text-rose-500 dark:text-rose-400",
};

export const ServerMember = ({
  currentMember: currentMemberProp,
  member,
  server,
}: ServerMemberProps) => {
  const params = useParams();
  const router = useRouter();
  const apiClient = useApiClient();
  const { member: contextCurrentMember } = useCurrentMember();
  const currentMember = currentMemberProp ?? contextCurrentMember;

  const [loadingId, setLoadingId] = useState("");
  const [optimisticRole, setOptimisticRole] = useState(member.role);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  if (!currentMember) return null;

  const icon = roleIconMap[optimisticRole];

  const onClick = async () => {
    if (member.profileId === currentMember.profileId) {
      return;
    }

    setLoadingId(member.id);
    try {
      const conversation = await createConversation(apiClient, member.profile.email);
      router.push(`/servers/me/${conversation.id}`);
      router.refresh();
    } catch (error) {
      console.error(error);
      toast.error("Failed to open direct message.");
    } finally {
      setLoadingId("");
    }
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
    <div className="group relative mb-0.5 flex w-full items-center gap-x-2 rounded-md px-2 py-1.5 transition hover:bg-zinc-300/60 dark:hover:bg-white/[0.07]">
      <button
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-x-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
      >
        <UserAvatar
          src={member.profile.imageUrl}
          className="h-8 w-8 md:h-8 md:w-8"
          userId={member.profile.userId}
        />
        <p
          className={cn(
            "line-clamp-1 text-left text-sm font-medium transition",
            roleColorMap[optimisticRole],
            params?.memberId === member.id &&
            "text-zinc-900 dark:text-white"
          )}
        >
          {member.profile.name}
        </p>
        {icon}
      </button>

      {/* Menu quản lý */}
      {canManage && loadingId !== member.id && (
        <div
          className={cn(
            "ml-auto flex shrink-0 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100",
            isMenuOpen && "opacity-100",
          )}
        >
          <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
            <DropdownMenuTrigger asChild>
              <button
                className="rounded-md p-1 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10"
                onClick={(event) => event.stopPropagation()}
                aria-label={`Manage ${member.profile.name}`}
              >
                <MoreVertical className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="bottom"
              sideOffset={6}
              collisionPadding={12}
              className="w-52 border-zinc-200 bg-white p-2 text-zinc-800 shadow-xl dark:border-white/10 dark:bg-[#111214] dark:text-zinc-300"
            >
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="flex items-center">
                  <ShieldQuestion className="w-4 h-4 mr-2" />
                  <span>Role</span>
                </DropdownMenuSubTrigger>
                <DropdownMenuPortal>
                  <DropdownMenuSubContent
                    alignOffset={-4}
                    sideOffset={8}
                    collisionPadding={12}
                    className="border-zinc-200 bg-white p-2 text-zinc-800 shadow-xl dark:border-white/10 dark:bg-[#111214] dark:text-zinc-300"
                  >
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
        <Loader2 className="ml-auto h-4 w-4 animate-spin text-zinc-500" />
      )}
    </div>
  );
};
