// client/src/components/chat/chat-header.tsx
"use client";

import { Hash, Users } from "lucide-react";
import { MobileToggle } from "@/components/mobile-toggle";
import { UserAvatar } from "../user-avatar";
import { FullServer, Profile } from "@/types";
import { SocketIndicator } from "../socket-indicator";
import { useChatLayoutStore } from "../../hooks/use-chat-layout-store";

interface ChatHeaderProps {
  server: FullServer;
  name: string;
  type: "channel" | "conversation";
  imageUrl?: string;
  profile: Profile;
}

export const ChatHeader = ({
  server,
  name,
  type,
  imageUrl,
  profile,
}: ChatHeaderProps) => {
  const { toggleMemberSidebar } = useChatLayoutStore();

  return (
    <div className="text-md font-semibold px-3 flex items-center h-12 border-neutral-200 dark:border-neutral-800 border-b-2">
      <MobileToggle server={server} profile={profile} />

      {type === "channel" && (
        <Hash className="w-5 h-5 text-zinc-500 dark:text-zinc-400 mr-2" />
      )}

      {type === "conversation" && imageUrl && (
        <UserAvatar src={imageUrl} className="h-8 w-8 md:h-8 md:w-8 mr-2" />
      )}

      <p className="font-semibold text-md text-black dark:text-white">{name}</p>

      <div className="ml-auto flex items-center">
        <button
          onClick={toggleMemberSidebar}
          className="p-1 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 rounded-md transition mr-2"
        >
          <Users className="h-5 w-5 text-zinc-500 dark:text-zinc-400" />
        </button>
        <SocketIndicator />
      </div>
    </div>
  );
};
