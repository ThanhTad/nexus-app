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
    <div className="flex h-full min-w-0 overflow-hidden">
      <div className="hidden h-full w-60 shrink-0 flex-col md:flex">
        <ServerSidebarSkeleton />
      </div>

      <div className="flex h-full min-w-0 flex-1 flex-col">
        <ChatHeaderSkeleton />
        <ChatMessagesSkeleton />
        <ChatInputSkeleton />
      </div>

      <div className="hidden h-full w-60 bg-gray-200 dark:bg-[var(--nexus-sidebar)] md:block">
        <MemberSidebarSkeleton />
      </div>
    </div>
  );
};
