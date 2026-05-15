// client/src/components/layout/channel-layout.tsx
"use client";

import { useChatLayoutStore } from "@/hooks/use-chat-layout-store";
import { cn } from "@/lib/utils";

export const ChannelLayout = ({
  left,
  main,
  right,
}: {
  left: React.ReactNode;
  main: React.ReactNode;
  right: React.ReactNode;
}) => {
  const { isMemberSidebarOpen } = useChatLayoutStore();

  return (
    <div className="flex h-full min-w-0 overflow-hidden">
      <div className="hidden h-full w-60 shrink-0 flex-col md:flex">{left}</div>

      <div className="h-full min-w-0 flex-1">{main}</div>

      <div
        className={cn(
          "hidden h-full overflow-hidden bg-gray-200 transition-all duration-300 ease-in-out dark:bg-[var(--nexus-sidebar)] md:block",
          isMemberSidebarOpen ? "w-60" : "w-0"
        )}
      >
        {right}
      </div>
    </div>
  );
};
