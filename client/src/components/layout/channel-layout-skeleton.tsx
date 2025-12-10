// e:\nexus-app\client\src\components\layout\channel-layout-skeleton.tsx

import { ServerSidebarSkeleton } from "@/components/server/server-sidebar-skeleton";
import { MemberSidebarSkeleton } from "@/components/member/member-sidebar-skeleton";
import {
  ChatHeaderSkeleton,
  ChatInputSkeleton,
  ChatMessagesSkeleton,
} from "@/components/chat/chat-loading-skeleton";

export const ChannelLayoutSkeleton = () => {
  return (
    <div className="h-full flex">
      <div className="hidden md:flex h-full w-60 flex-col shrink-0">
        <ServerSidebarSkeleton />
      </div>

      <div className="flex-1 h-full flex flex-col">
        <ChatHeaderSkeleton />
        <ChatMessagesSkeleton />
        <ChatInputSkeleton />
      </div>

      <div className="hidden md:block h-full w-60 bg-gray-200 dark:bg-[#2B2D31]">
        <MemberSidebarSkeleton />
      </div>
    </div>
  );
};
