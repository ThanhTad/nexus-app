// client/src/components/chat/chat-header.tsx
"use client";

import { Hash, Users } from "lucide-react";
import { MobileToggle } from "@/components/mobile-toggle";
import { UserAvatar } from "../user-avatar";
import { FullServer, Profile } from "@/types";
import { SocketIndicator } from "../socket-indicator";
import { useChatLayoutStore } from "../../hooks/use-chat-layout-store";

// Định nghĩa props riêng cho từng loại
interface ChannelChatHeaderProps {
  type: "channel";
  name: string;
  server: FullServer; // Bắt buộc khi là channel
  profile: Profile; // Bắt buộc khi là channel
}

interface ConversationChatHeaderProps {
  type: "conversation";
  name: string;
  imageUrl: string; // Bắt buộc khi là conversation
}

// Kết hợp chúng lại
type ChatHeaderProps = ChannelChatHeaderProps | ConversationChatHeaderProps;

export const ChatHeader = (props: ChatHeaderProps) => {
  const { toggleMemberSidebar } = useChatLayoutStore();
  const { name, type } = props; // Lấy các props chung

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
        {/* Nút Member list chỉ hiển thị khi là channel */}
        {type === "channel" && (
          <button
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
