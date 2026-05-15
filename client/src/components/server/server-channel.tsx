"use client";

import React, { useMemo } from "react";
import {
  Channel,
  ChannelType,
  FullServer,
  Member,
  MemberRole,
  Profile,
} from "@/types";
import {
  Hash,
  Mic,
  MicOff,
  Video,
  HeadphoneOff,
  Lock,
  MoreVertical,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ActionTooltip } from "@/components/action-tooltip";
import { useWebRTC } from "@/hooks/webrtc/useWebRTC";
import { UserAvatar } from "../user-avatar";
import { useSocket } from "../providers/socket-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { useWebRTCStore } from "@/hooks/webrtc/store";
import { useModalStore } from "@/hooks/use-modal-store";

interface VoiceMemberItemProps {
  member: Member & { profile: Profile };
  socketId: string;
}

const VoiceMemberItem = React.memo(
  ({ member, socketId }: VoiceMemberItemProps) => {
    const { socket } = useSocket();

    const isMe = socket?.id === socketId;

    const isMemberMuted = useWebRTCStore((state) =>
      isMe ? state.isMuted : state.remoteUserStates[socketId]?.isMuted,
    );

    const isMemberDeafened = useWebRTCStore((state) =>
      isMe ? state.isDeafened : state.remoteUserStates[socketId]?.isDeafened,
    );

    const isSpeaking = useWebRTCStore((state) =>
      state.speakingUsers.has(socketId),
    );

    return (
      <div className="group flex items-center justify-between rounded-md py-1 pl-1 pr-2 transition hover:bg-zinc-300/40 dark:hover:bg-white/[0.04]">
        <div className="flex items-center gap-x-2 overflow-hidden">
          <div
            className={cn(
              "relative rounded-full transition-all duration-200 border-2 border-transparent",
              isSpeaking &&
              !isMemberMuted &&
              "border-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.55)]",
            )}
          >
            <UserAvatar
              src={member.profile.imageUrl}
              userId={member.profile.userId}
              className="h-6 w-6 md:h-6 md:w-6"
            />
          </div>
          <span
            className={cn(
              "text-xs truncate transition-colors duration-200",
              isSpeaking
                ? "font-semibold text-emerald-500 dark:text-emerald-400"
                : "text-zinc-500 group-hover:text-zinc-700 dark:text-zinc-400 dark:group-hover:text-zinc-200",
            )}
          >
            {member.profile.name}
          </span>
        </div>

        {/* Icons trạng thái */}
        <div className="flex items-center gap-x-1">
          {isMemberDeafened && (
            <ActionTooltip label="Deafened">
              <HeadphoneOff className="h-3 w-3 text-rose-500" />
            </ActionTooltip>
          )}
          {!isMemberDeafened && isMemberMuted && (
            <ActionTooltip label="Muted">
              <MicOff className="h-3 w-3 text-rose-500" />
            </ActionTooltip>
          )}
        </div>
      </div>
    );
  },
);
VoiceMemberItem.displayName = "VoiceMemberItem";

// --- COMPONENT CHÍNH ---
interface ServerChannelProps {
  channel: Channel;
  role?: MemberRole;
  server: FullServer;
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
  const {
    joinVoiceChannel,
    leaveVoiceChannel,
    activeChannelId,
    channelUsers,
    voiceChannelMembers,
  } = useWebRTC();
  const { onOpen } = useModalStore();

  const Icon = iconMap[channel.type];
  const isVoiceChannel =
    channel.type === ChannelType.AUDIO || channel.type === ChannelType.VIDEO;
  const isActive = params?.channelId === channel.id;
  const isConnected = activeChannelId === channel.id;

  const onClick = () => {
    if (isVoiceChannel) {
      if (!isConnected) {
        if (activeChannelId) {
          leaveVoiceChannel();
        }
        joinVoiceChannel(channel.id);
      }
      router.push(`/servers/${server.id}/channels/${channel.id}`);
    } else {
      router.push(`/servers/${server.id}/channels/${channel.id}`);
    }
  };

  const membersToRender = useMemo(() => {
    const rawUsers = isConnected
      ? Object.values(voiceChannelMembers)
      : channelUsers[channel.id] || [];

    if (!rawUsers.length) return [];

    const serverMembersByUserId = new Map<
      string,
      Member & { profile: Profile }
    >();
    server.members.forEach((m) =>
      serverMembersByUserId.set(m.profile.userId, m),
    );

    return rawUsers
      .map((u) => {
        const member = serverMembersByUserId.get(u.userId);
        if (!member) return null;
        return { ...member, socketId: u.socketId };
      })
      .filter(Boolean) as (Member & { profile: Profile; socketId: string })[];
  }, [
    isConnected,
    voiceChannelMembers,
    channelUsers,
    channel.id,
    server.members,
  ]);

  return (
    <div>
      <div
        className={cn(
          "group mb-0.5 flex w-full items-center gap-x-2 rounded-md px-2 py-1.5 transition",
          "hover:bg-zinc-300/60 dark:hover:bg-white/[0.07]",
          (isActive || isConnected) && "bg-zinc-300/80 dark:bg-[var(--nexus-surface-hover)]",
        )}
      >
        <button
          onClick={onClick}
          className="flex min-w-0 flex-1 items-center gap-x-2 text-left"
        >
          <Icon
            className={cn(
              "h-4 w-4 flex-shrink-0 text-zinc-500 transition dark:text-zinc-400",
              isConnected && "text-emerald-500 dark:text-emerald-400",
            )}
          />
          <p
            className={cn(
              "line-clamp-1 text-sm font-medium transition",
              "text-zinc-600 group-hover:text-zinc-800 dark:text-zinc-400 dark:group-hover:text-zinc-200",
              (isActive || isConnected) &&
              "text-zinc-900 dark:text-white",
            )}
          >
            {channel.name}
          </p>
        </button>
        {channel.name !== "general" && role !== MemberRole.GUEST && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                aria-label={`${channel.name} options`}
                className="ml-auto flex items-center justify-center rounded p-1 opacity-0 transition hover:bg-zinc-200 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 group-hover:opacity-100 dark:hover:bg-white/10"
                onClick={(event) => event.stopPropagation()}
              >
                <MoreVertical className="w-4 h-4 text-zinc-500 dark:text-zinc-400" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              side="bottom"
              className="w-40 border-zinc-200 bg-white p-2 text-sm font-medium text-zinc-800 shadow-xl dark:border-white/10 dark:bg-[#111214] dark:text-zinc-300"
            >
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen("editChannel", { server, channel });
                }}
              >
                Edit Channel
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onOpen("deleteChannel", { server, channel });
                }}
                className="text-rose-500 hover:text-rose-600"
              >
                Delete Channel
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}

        {channel.name === "general" && (
          <Lock className="ml-auto h-3.5 w-3.5 text-zinc-500 dark:text-zinc-500" />
        )}
      </div>

      {membersToRender.length > 0 && (
        <div className="space-y-0.5 py-1 pl-7">
          {membersToRender.map((member) => {
            if (isConnected) {
              return (
                <VoiceMemberItem
                  key={member.socketId}
                  member={member}
                  socketId={member.socketId}
                />
              );
            } else {
              return (
                <div key={member.id} className="flex items-center gap-x-2 rounded-md py-1 pl-1 pr-2 transition hover:bg-zinc-300/40 dark:hover:bg-white/[0.04]">
                  <UserAvatar
                    src={member.profile.imageUrl}
                    userId={member.profile.userId}
                    className="h-6 w-6 md:h-6 md:w-6 grayscale-[0.5] opacity-70 group-hover:opacity-100 transition"
                  />
                  <span className="truncate text-xs text-zinc-500 transition group-hover:text-zinc-700 dark:text-zinc-400 dark:group-hover:text-zinc-200">
                    {member.profile.name}
                  </span>
                </div>
              );
            }
          })}
        </div>
      )}
    </div>
  );
};
