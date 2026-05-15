// src/components/layout/voice-channel-layout.tsx
"use client";

import { useChatLayoutStore } from "@/hooks/use-chat-layout-store";
import { cn } from "@/lib/utils";
import { MessageSquareText } from "lucide-react";

interface VoiceChannelLayoutProps {
  mainContent: React.ReactNode;
  chatSidebar: React.ReactNode;
}

export const VoiceChannelLayout = ({
  mainContent,
  chatSidebar,
}: VoiceChannelLayoutProps) => {
  const { isChatSidebarOpen, setChatSidebarOpen } = useChatLayoutStore();

  return (
    <div className="flex h-full min-w-0 overflow-hidden bg-[#202225] dark:bg-[#202225]">
      {/* Main content (MediaGrid) */}
      <main className="h-full min-w-0 flex-1 overflow-hidden p-3 sm:p-4">{mainContent}</main>

      {/* Chat Sidebar (collapsible) */}
      <aside
        className={cn(
          "hidden h-full flex-col overflow-hidden border-l border-white/10 bg-white transition-all duration-300 ease-in-out dark:bg-[var(--nexus-main)] md:flex",
          isChatSidebarOpen ? "w-[360px] max-w-[42vw]" : "w-12"
        )}
      >
        {isChatSidebarOpen ? (
          <div className="flex h-full w-[360px] flex-col">{chatSidebar}</div>
        ) : (
          <div className="flex h-full w-12 items-start justify-center pt-3">
            <button
              type="button"
              aria-label="Open voice chat"
              onClick={() => setChatSidebarOpen(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#111214]/90 text-zinc-300 shadow-lg transition hover:bg-[#18191c] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
            >
              <MessageSquareText className="h-4 w-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};
