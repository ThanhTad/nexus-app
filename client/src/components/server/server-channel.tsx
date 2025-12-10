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
import { useWebRTC } from "../providers/webrtc-provider";
import { UserAvatar } from "../user-avatar";
import { useSocket } from "../providers/socket-provider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../ui/dropdown-menu";

interface VoiceMemberItemProps {
  member: Member & { profile: Profile };
  socketId: string;
}

const VoiceMemberItem = React.memo(
  ({ member, socketId }: VoiceMemberItemProps) => {
    const { remoteUserStates, speakingUsers, isMuted, isDeafened } =
      useWebRTC();
    const { socket } = useSocket();

    const isMe = socket?.id === socketId;

    const isMemberMuted = isMe ? isMuted : remoteUserStates[socketId]?.isMuted;
    const isMemberDeafened = isMe
      ? isDeafened
      : remoteUserStates[socketId]?.isDeafened;
    const isSpeaking = speakingUsers.has(socketId);

    return (
      <div className="flex items-center justify-between group py-1 pr-2">
        <div className="flex items-center gap-x-2 overflow-hidden">
          <div
            className={cn(
              "relative rounded-full transition-all duration-200 border-2 border-transparent",
              isSpeaking &&
                !isMemberMuted &&
                "border-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.6)]"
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
                ? "text-emerald-500 font-semibold"
                : "text-zinc-500 dark:text-zinc-400 group-hover:text-zinc-600 dark:group-hover:text-zinc-300"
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
  }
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

  const Icon = iconMap[channel.type];
  const isVoiceChannel =
    channel.type === ChannelType.AUDIO || channel.type === ChannelType.VIDEO;
  const isActive = params?.channelId === channel.id;
  const isConnected = activeChannelId === channel.id;

  const onClick = () => {
    if (isVoiceChannel) {
      if (isConnected) {
        leaveVoiceChannel();
      } else {
        joinVoiceChannel(channel.id);
      }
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
      serverMembersByUserId.set(m.profile.userId, m)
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
          "group flex items-center gap-x-2 w-full px-2 py-2 mb-1 rounded-md transition",
          "hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50",
          isActive && "bg-zinc-700/20 dark:bg-zinc-700"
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
              (isActive || isConnected) &&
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

      {membersToRender.length > 0 && (
        <div className="pl-8 py-1 space-y-1">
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
                <div key={member.id} className="flex items-center gap-x-2 py-1">
                  <UserAvatar
                    src={member.profile.imageUrl}
                    userId={member.profile.userId}
                    className="h-6 w-6 md:h-6 md:w-6 grayscale-[0.5] opacity-70 group-hover:opacity-100 transition"
                  />
                  <span className="text-xs text-zinc-500 dark:text-zinc-400 truncate group-hover:text-zinc-600 dark:group-hover:text-zinc-300 transition">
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
