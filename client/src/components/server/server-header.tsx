"use client";

import { MemberWithProfile, ServerWithMembersWithProfiles } from "@/types";
import { MemberRole } from "@/types";
import {
  ChevronDown,
  LogOut,
  PlusCircle,
  Settings,
  Trash,
  UserPlus,
  Users,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useModalStore } from "@/hooks/use-modal-store";

interface ServerHeaderProps {
  server: ServerWithMembersWithProfiles;
  currentMember?: MemberWithProfile;
  role?: MemberRole;
}

export const ServerHeader = ({ server, currentMember, role }: ServerHeaderProps) => {
  const { onOpen } = useModalStore();

  const isAdmin = role === MemberRole.ADMIN;
  const isModerator = isAdmin || role === MemberRole.MODERATOR;

  const baseItem =
    "px-3 py-2 text-sm cursor-pointer flex items-center rounded-md hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors";
  const baseIcon = "h-4 w-4 ml-auto text-zinc-500 dark:text-zinc-400";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="focus:outline-none" asChild>
        <button className="flex h-12 w-full items-center border-b border-zinc-300/70 px-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-300/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:border-white/10 dark:text-zinc-100 dark:hover:bg-white/[0.06]">
          <span className="truncate">{server.name}</span>
          <ChevronDown className="ml-auto h-4 w-4 text-zinc-500 dark:text-zinc-400" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56 space-y-1 border-zinc-200 bg-white p-2 font-medium text-zinc-800 shadow-xl dark:border-white/10 dark:bg-[#111214] dark:text-zinc-300">
        {isModerator && (
          <DropdownMenuItem
            onClick={() => onOpen("invite", { server })}
            className={`${baseItem} text-indigo-600 dark:text-indigo-400`}
          >
            Invite People
            <UserPlus className={baseIcon} />
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem
            onClick={() => onOpen("editServer")}
            className={baseItem}
          >
            Server Settings
            <Settings className={baseIcon} />
          </DropdownMenuItem>
        )}
        {isAdmin && (
          <DropdownMenuItem
            onClick={() => onOpen("members", { server, currentMember })}
            className={baseItem}
          >
            Manage Members
            <Users className={baseIcon} />
          </DropdownMenuItem>
        )}
        {isModerator && (
          <DropdownMenuItem
            onClick={() => onOpen("createChannel", { server })}
            className={baseItem}
          >
            Create Channel
            <PlusCircle className={baseIcon} />
          </DropdownMenuItem>
        )}
        {isModerator && <DropdownMenuSeparator />}

        {isAdmin && (
          <DropdownMenuItem
            onClick={() => onOpen("deleteServer", { server })}
            className={`${baseItem} text-rose-500 hover:text-rose-600`}
          >
            Delete Server
            <Trash className={baseIcon} />
          </DropdownMenuItem>
        )}
        {!isAdmin && (
          <DropdownMenuItem
            onClick={() => onOpen("leaveServer", { server })}
            className={`${baseItem} text-rose-500 hover:text-rose-600`}
          >
            Leave Server
            <LogOut className={baseIcon} />
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
