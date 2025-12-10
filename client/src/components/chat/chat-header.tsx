// client/src/components/chat/chat-header.tsx
"use client";

import { Hash, MessageSquare, Users } from "lucide-react";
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

  return (
    <div className="text-md font-semibold px-3 flex items-center h-12 border-neutral-200 dark:border-neutral-800 border-b-2">
      {/* MobileToggle chỉ hiển thị khi là channel */}
      {type === "channel" && (
        <MobileToggle server={props.server} profile={props.profile} />
      )}

      {type === "channel" && (
        <Hash className="w-5 h-5 text-zinc-500 dark:text-zinc-400 mr-2" />
      )}

      {/* Avatar chỉ hiển thị khi là conversation */}
      {type === "conversation" && (
        <UserAvatar
          src={props.imageUrl}
          className="h-8 w-8 md:h-8 md:w-8 mr-2"
        />
      )}

      <p className="font-semibold text-md text-black dark:text-white">{name}</p>

      <div className="ml-auto flex items-center">
        {/* THÊM MỚI: Nút toggle chat sidebar cho kênh voice/video */}
        {isVoiceOrVideo && (
          <ActionTooltip label="Toggle Chat" side="left">
            <button
              aria-label="Toggle chat sidebar"
              onClick={toggleChatSidebar}
              className="p-1 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 rounded-md transition mr-2"
            >
              <MessageSquare className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
            </button>
          </ActionTooltip>
        )}

        {/* Nút Member list chỉ hiển thị khi là channel */}
        {type === "channel" && (
          <button
            aria-label="Toggle member list"
            onClick={toggleMemberSidebar}
            className="p-1 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 rounded-md transition mr-2"
          >
            <Users className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
          </button>
        )}
        <SocketIndicator />
      </div>
    </div>
  );
};
