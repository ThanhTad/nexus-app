"use client";

import { ServerWithMembersWithProfiles } from "@/types";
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
  role?: MemberRole;
}

export const ServerHeader = ({ server, role }: ServerHeaderProps) => {
  const { onOpen } = useModalStore();

  const isAdmin = role === MemberRole.ADMIN;
  const isModerator = isAdmin || role === MemberRole.MODERATOR;

  // class chung cho menu item
  const baseItem =
    "px-3 py-2 text-sm cursor-pointer flex items-center hover:bg-zinc-100 dark:hover:bg-zinc-700/50 transition-colors";
  const baseIcon = "h-4 w-4 ml-auto text-zinc-500 dark:text-zinc-400";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="focus:outline-none" asChild>
        <button className="w-full text-md font-semibold px-3 flex items-center h-12 border-neutral-200 dark:border-neutral-800 border-b-2 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 transition">
          {server.name}
          <ChevronDown className="h-5 w-5 ml-auto" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-56 font-medium text-black dark:text-neutral-400 space-y-[2px]">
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
            onClick={() => onOpen("members", { server })}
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
            className={`${baseItem} text-rose-500 hover:text-rose-600`}
          >
            Delete Server
            <Trash className={baseIcon} />
          </DropdownMenuItem>
        )}
        {!isAdmin && (
          <DropdownMenuItem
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
