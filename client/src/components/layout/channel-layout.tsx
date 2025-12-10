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
    <div className="h-full flex">
      <div className="hidden md:flex h-full w-60 flex-col shrink-0">{left}</div>

      <div className="flex-1 h-full">{main}</div>

      <div
        className={cn(
          "hidden md:block h-full overflow-hidden transition-all duration-300 ease-in-out bg-gray-200 dark:bg-[#2B2D31]",
          isMemberSidebarOpen ? "w-60" : "w-0"
        )}
      >
        {right}
      </div>
    </div>
  );
};
