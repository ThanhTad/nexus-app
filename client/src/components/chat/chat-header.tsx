// client/src/components/chat/chat-header.tsx
"use client";

import { Hash, MessageSquare, Mic, Users, Video } from "lucide-react";
import { MobileToggle } from "@/components/mobile-toggle";
import { UserAvatar } from "../user-avatar";
import { ChannelType, FullServer, Profile } from "@/types";
import { SocketIndicator } from "../socket-indicator";
import { useChatLayoutStore } from "../../hooks/use-chat-layout-store";
import { ActionTooltip } from "../action-tooltip";

// Định nghĩa props riêng cho từng loại
interface ChannelChatHeaderProps {
  type: "channel";
  name: string;
  server: FullServer; // Bắt buộc khi là channel
  profile: Profile; // Bắt buộc khi là channel
  channelType: ChannelType;
}

interface ConversationChatHeaderProps {
  type: "conversation";
  name: string;
  imageUrl: string; // Bắt buộc khi là conversation
}

// Kết hợp chúng lại
type ChatHeaderProps = ChannelChatHeaderProps | ConversationChatHeaderProps;

export const ChatHeader = (props: ChatHeaderProps) => {
  const { toggleMemberSidebar, toggleChatSidebar } = useChatLayoutStore();
  const { name, type } = props; // Lấy các props chung

  const isVoiceOrVideo =
    props.type === "channel" &&
    (props.channelType === ChannelType.AUDIO ||
      props.channelType === ChannelType.VIDEO);

  const ChannelIcon =
    props.type === "channel" && props.channelType === ChannelType.AUDIO
      ? Mic
      : props.type === "channel" && props.channelType === ChannelType.VIDEO
        ? Video
        : Hash;

  return (
    <div className="flex h-12 shrink-0 items-center border-b border-zinc-300/70 bg-white/80 px-3 text-sm font-semibold text-zinc-900 shadow-[0_1px_0_rgb(0_0_0/0.02)] backdrop-blur dark:border-white/10 dark:bg-[var(--nexus-main)]/95 dark:text-zinc-100">
      {/* MobileToggle chỉ hiển thị khi là channel */}
      {type === "channel" && (
        <MobileToggle server={props.server} profile={props.profile} />
      )}

      {type === "channel" && (
        <div className="mr-2 flex h-7 w-7 items-center justify-center rounded-md bg-zinc-200/70 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
          <ChannelIcon className="h-4 w-4" />
        </div>
      )}

      {/* Avatar chỉ hiển thị khi là conversation */}
      {type === "conversation" && (
        <UserAvatar
          src={props.imageUrl}
          className="mr-2 h-8 w-8 md:h-8 md:w-8"
        />
      )}

      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-zinc-900 dark:text-white">
          {type === "channel" ? name : name}
        </p>
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        {/* THÊM MỚI: Nút toggle chat sidebar cho kênh voice/video */}
        {isVoiceOrVideo && (
          <ActionTooltip label="Toggle Chat" side="left">
            <button
              aria-label="Toggle chat sidebar"
              onClick={toggleChatSidebar}
              className="rounded-md p-2 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10"
            >
              <MessageSquare className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
            </button>
          </ActionTooltip>
        )}

        {/* Nút Member list chỉ hiển thị khi là channel */}
        {type === "channel" && (
          <button
            aria-label="Toggle member list"
            onClick={toggleMemberSidebar}
            className="rounded-md p-2 transition hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10"
          >
            <Users className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
          </button>
        )}
        <SocketIndicator />
      </div>
    </div>
  );
};
