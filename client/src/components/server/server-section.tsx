"use client";

import {
  ChannelType,
  MemberRole,
  MemberWithProfile,
  ServerWithMembersWithProfiles,
} from "@/types";
import { ActionTooltip } from "@/components/action-tooltip";
import { Plus, Settings } from "lucide-react";
import { useModalStore } from "@/hooks/use-modal-store";

interface ServerSectionProps {
  label: string;
  role?: MemberRole;
  sectionType: "channels" | "members";
  channelType?: ChannelType;
  server?: ServerWithMembersWithProfiles;
  currentMember?: MemberWithProfile;
}

export const ServerSection = ({
  label,
  role,
  sectionType,
  channelType,
  server,
  currentMember,
}: ServerSectionProps) => {
  const { onOpen } = useModalStore();

  return (
    <div className="flex items-center justify-between px-1 pt-4 pb-1.5">
      <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {label}
      </p>
      {/* Nút tạo kênh */}
      {role !== MemberRole.GUEST && sectionType === "channels" && (
        <ActionTooltip label="Create Channel" side="top">
          <button
            onClick={() => onOpen("createChannel", { server, channelType })}
            className="rounded p-0.5 text-zinc-500 transition hover:bg-zinc-300/60 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            aria-label={`Create ${label.toLowerCase()} channel`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </ActionTooltip>
      )}
      {/* Nút quản lý thành viên */}
      {role === MemberRole.ADMIN && sectionType === "members" && (
        <ActionTooltip label="Manage Members" side="top">
          <button
            onClick={() => onOpen("members", { server, currentMember })}
            className="rounded p-0.5 text-zinc-500 transition hover:bg-zinc-300/60 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            aria-label="Manage members"
          >
            <Settings className="h-4 w-4" />
          </button>
        </ActionTooltip>
      )}
    </div>
  );
};
