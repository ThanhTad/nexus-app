"use client";

import { Channel, ChannelType, MemberRole, Server } from "@/types";
import { Hash, Lock, Mic, MoreVertical, Video } from "lucide-react";
import { useParams, useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { ActionTooltip } from "@/components/action-tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ServerChannelProps {
  channel: Channel;
  role?: MemberRole;
  server: Server;
}

const iconMap = {
  [ChannelType.TEXT]: Hash,
  [ChannelType.AUDIO]: Mic,
  [ChannelType.VIDEO]: Video,
};

export const ServerChannel = ({
  channel,
  server,
  role,
}: ServerChannelProps) => {
  const params = useParams();
  const router = useRouter();

  const Icon = iconMap[channel.type];
  const isActive = params?.channelId === channel.id;

  const onClick = () => {
    router.push(`/servers/${server.id}/channels/${channel.id}`);
  };

  return (
    <div
      className={cn(
        "group flex items-center gap-x-2 w-full px-2 py-2 mb-1 rounded-md transition",
        "hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50",
        isActive &&
          "bg-zinc-700/20 dark:bg-zinc-700 hover:bg-zinc-700/30 dark:hover:bg-zinc-600"
      )}
    >
      <button
        onClick={onClick}
        className="flex flex-1 items-center gap-x-2 text-left"
      >
        <Icon className="flex-shrink-0 w-5 h-5 text-zinc-500 dark:text-zinc-400" />
        <p
          className={cn(
            "line-clamp-1 font-semibold text-sm transition",
            "text-zinc-500 group-hover:text-zinc-600 dark:text-zinc-400 dark:group-hover:text-zinc-300",
            isActive &&
              "text-primary dark:text-zinc-200 dark:group-hover:text-white"
          )}
        >
          {channel.name}
        </p>
      </button>

      {channel.name !== "general" && role !== MemberRole.GUEST && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <ActionTooltip label="Options">
              <button className="hidden group-hover:flex items-center justify-center ml-auto p-1 rounded hover:bg-zinc-200 dark:hover:bg-zinc-600 transition">
                <MoreVertical className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              </button>
            </ActionTooltip>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-40 text-sm font-medium text-black dark:text-neutral-400">
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation(); /* TODO: Open Edit Modal */
              }}
            >
              Edit Channel
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={(e) => {
                e.stopPropagation(); /* TODO: Open Delete Modal */
              }}
              className="text-rose-500 hover:text-rose-600"
            >
              Delete Channel
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {channel.name === "general" && (
        <Lock className="ml-auto w-4 h-4 text-zinc-500 dark:text-zinc-400" />
      )}
    </div>
  );
};
