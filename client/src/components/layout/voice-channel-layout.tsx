// src/components/layout/voice-channel-layout.tsx
"use client";

import { useChatLayoutStore } from "@/hooks/use-chat-layout-store";
import { cn } from "@/lib/utils";

interface VoiceChannelLayoutProps {
  mainContent: React.ReactNode;
  chatSidebar: React.ReactNode;
}

export const VoiceChannelLayout = ({
  mainContent,
  chatSidebar,
}: VoiceChannelLayoutProps) => {
  const { isChatSidebarOpen } = useChatLayoutStore();

  return (
    <div className="flex h-full">
      {/* Main content (MediaGrid) */}
      <main className="flex-1 h-full p-4 overflow-y-auto">{mainContent}</main>

      {/* Chat Sidebar (collapsible) */}
      <aside
        className={cn(
          "h-full flex flex-col bg-white dark:bg-[#313338] border-l border-zinc-200 dark:border-zinc-700 transition-all duration-300 ease-in-out",
          isChatSidebarOpen ? "w-[350px]" : "w-0"
        )}
      >
        <div className="w-[350px] h-full flex flex-col">{chatSidebar}</div>
      </aside>
    </div>
  );
};
