// src/components/conversation/conversation-sidebar.tsx
"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { ConversationWithProfiles, Profile } from "@/types";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "../user-avatar";
import { useDebounce } from "@/hooks/use-debounce";
import { useModalStore } from "@/hooks/use-modal-store";
import { ActionTooltip } from "../action-tooltip";
import { Plus, X } from "lucide-react";

interface ConversationSidebarProps {
  conversations: ConversationWithProfiles[];
  currentProfile: Profile;
}

export const ConversationSidebar = ({
  conversations,
  currentProfile,
}: ConversationSidebarProps) => {
  const params = useParams();
  const router = useRouter();
  const { onOpen } = useModalStore();
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  const filteredConversations = useMemo(() => {
    const term = debouncedSearchTerm.toLowerCase().trim();
    if (!term) return conversations;

    return conversations.filter((convo) => {
      const otherProfile =
        convo.profileOne.id === currentProfile.id
          ? convo.profileTwo
          : convo.profileOne;
      return otherProfile.name.toLowerCase().includes(term);
    });
  }, [conversations, debouncedSearchTerm, currentProfile.id]);

  return (
    <div className="flex h-full w-full flex-col bg-[#f2f3f5] text-primary shadow-[inset_-1px_0_0_rgb(0_0_0/0.06)] dark:bg-[var(--nexus-sidebar)] dark:shadow-[inset_-1px_0_0_var(--nexus-border)]">
      {/* Thanh tìm kiếm */}
      <div className="border-b border-zinc-300/70 p-2 dark:border-white/10">
        <Input
          placeholder="Find a conversation"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="h-8 border-none bg-zinc-300/60 text-sm text-zinc-900 placeholder:text-zinc-500 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#1f2125] dark:text-zinc-200 dark:placeholder:text-zinc-500"
        />
      </div>

      <div className="flex items-center justify-between px-3 pb-1.5 pt-4">
        <p className="text-[11px] font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Direct Messages
        </p>
        <ActionTooltip label="Create DM" side="top">
          <button
            onClick={() => onOpen("newConversation")}
            className="rounded p-0.5 text-zinc-500 transition hover:bg-zinc-300/60 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            aria-label="Create direct message"
          >
            <Plus className="h-4 w-4" />
          </button>
        </ActionTooltip>
      </div>

      {/* Danh sách các cuộc trò chuyện */}
      <ScrollArea className="flex-1 px-2.5">
        {/* 2. Xử lý trạng thái trống (Empty State) */}
        {filteredConversations.length === 0 ? (
          <p className="p-3 text-center text-sm text-zinc-500 dark:text-zinc-400">
            {searchTerm
              ? "No results found."
              : "You have no direct messages yet."}
          </p>
        ) : (
          filteredConversations.map((convo) => {
            const otherProfile =
              convo.profileOne.id === currentProfile.id
                ? convo.profileTwo
                : convo.profileOne;

            const isActive = params?.conversationId === convo.id;

            return (
              <div
                key={convo.id}
                className={cn(
                  "group relative my-0.5 flex w-full items-center rounded-md transition hover:bg-zinc-300/60 dark:hover:bg-white/[0.07]",
                  isActive &&
                    "bg-zinc-300/80 dark:bg-[var(--nexus-surface-hover)]",
                )}
              >
                <button
                  onClick={() => router.push(`/servers/me/${convo.id}`)}
                  aria-label={`Conversation with ${otherProfile.name}`}
                  className="flex min-w-0 flex-1 items-center rounded-md p-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                >
                  <UserAvatar
                    src={otherProfile.imageUrl}
                    userId={otherProfile.userId}
                    className="h-8 w-8"
                  />
                  <span className="ml-2 truncate text-sm font-medium text-zinc-600 transition group-hover:text-zinc-800 dark:text-zinc-300 dark:group-hover:text-zinc-100">
                    {otherProfile.name}
                  </span>
                </button>
                {isActive && (
                  <ActionTooltip label="Close DM" side="top">
                    <button
                      type="button"
                      aria-label="Close direct message"
                      onClick={() => router.push("/servers/me")}
                      className="mr-1 rounded p-1 text-zinc-500 opacity-80 transition hover:bg-zinc-400/30 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-100 md:opacity-0 md:group-hover:opacity-100"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </ActionTooltip>
                )}
              </div>
            );
          })
        )}
      </ScrollArea>
    </div>
  );
};
