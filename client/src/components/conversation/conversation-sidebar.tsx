// src/components/conversation/conversation-sidebar.tsx

"use an client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { ConversationWithProfiles, Profile } from "@/types";
import { cn } from "@/lib/utils";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "../user-avatar";
import { useDebounce } from "@/hooks/use-debounce";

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
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearchTerm = useDebounce(searchTerm, 300);

  // 1. Lọc danh sách conversations dựa trên searchTerm
  //    Sử dụng useMemo để tối ưu, chỉ tính toán lại khi cần thiết.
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
    <div className="flex flex-col h-full text-primary w-full dark:bg-[#2B2D31] bg-[#F2F3F5]">
      {/* Thanh tìm kiếm */}
      <div className="p-2">
        <Input
          placeholder="Find a conversation"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-zinc-300/50 dark:bg-zinc-700/75 border-none focus-visible:ring-0 text-black dark:text-zinc-200 focus-visible:ring-offset-0"
        />
      </div>
      <Separator className="bg-zinc-300 dark:bg-zinc-700 rounded-md my-1" />

      {/* Danh sách các cuộc trò chuyện */}
      <ScrollArea className="flex-1 px-3">
        {/* 2. Xử lý trạng thái trống (Empty State) */}
        {filteredConversations.length === 0 ? (
          <p className="text-sm text-center text-zinc-500 dark:text-zinc-400 p-3">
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

            return (
              <button
                key={convo.id}
                onClick={() => router.push(`/servers/me/${convo.id}`)}
                // 3. Cải thiện Accessibility với aria-label
                aria-label={`Conversation with ${otherProfile.name}`}
                className={cn(
                  "w-full relative group flex items-center p-2 rounded-md hover:bg-zinc-300/50 dark:hover:bg-zinc-700/50 transition my-1",
                  params?.conversationId === convo.id &&
                    "bg-zinc-300 dark:bg-zinc-700"
                )}
              >
                <UserAvatar
                  src={otherProfile.imageUrl}
                  userId={otherProfile.userId}
                  className="h-8 w-8"
                />
                <span className="font-semibold ml-2 text-zinc-600 dark:text-zinc-300 group-hover:text-zinc-800 dark:group-hover:text-zinc-200 transition">
                  {otherProfile.name}
                </span>
              </button>
            );
          })
        )}
      </ScrollArea>
    </div>
  );
};
