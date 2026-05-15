"use client";

import { useChatSocket } from "@/hooks/use-chat-socket";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { useApiClient } from "@/hooks/use-api-client";
import { FIVE_MINUTES_IN_MS, QUERY_KEYS, SOCKET_EVENTS } from "@/lib/constants";
import { DirectMessage, MessageWithMemberWithProfile } from "@/types";

import { ChatItem } from "./chat-item";
import { ChatWelcome } from "./chat-welcome";
import { useChatScroll } from "@/hooks/use-chat-scroll";

interface ChatMessagesProps {
  chatId: string;
  channelName: string;
  type: "channel" | "conversation";
  currentProfileId?: string;
}

type ChatMessage = MessageWithMemberWithProfile | DirectMessage;

const getMessageProfileId = (message: ChatMessage) =>
  "member" in message ? message.member.profileId : message.profileId;

export const ChatMessages = ({
  chatId,
  channelName,
  type,
  currentProfileId,
}: ChatMessagesProps) => {
  const apiClient = useApiClient();
  const queryKey = QUERY_KEYS.chatMessages(chatId);

  let addKey: string, updateKey: string;
  if (type === "channel") {
    addKey = SOCKET_EVENTS.newChannelMessage(chatId);
    updateKey = SOCKET_EVENTS.updateChannelMessage(chatId);
  } else {
    addKey = SOCKET_EVENTS.newDirectMessage;
    updateKey = SOCKET_EVENTS.updateDirectMessage(chatId);
  }

  useChatSocket({ addKey, updateKey, queryKey, chatId, type });

  const { ref: loadMoreRef, inView } = useInView();
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } =
    useInfiniteQuery({
      queryKey,
      queryFn: async ({ pageParam = undefined }) => {
        const url =
          type === "channel"
            ? `/api/channels/${chatId}/messages`
            : "/api/direct-messages";
        const params =
          type === "channel"
            ? { cursor: pageParam }
            : { conversationId: chatId, cursor: pageParam };
        const res = await apiClient.get(url, { params });
        return res.data;
      },
      getNextPageParam: (lastPage) => lastPage?.nextCursor,
      initialPageParam: undefined as undefined,
    });

  const allMessages = useMemo(() => {
    if (!data?.pages) return [];
    return data.pages
      .slice()
      .reverse()
      .flatMap((page) => (page.items as ChatMessage[]).slice().reverse());
  }, [data]);

  const { isUserAtBottom, isInitialLoad, setIsInitialLoad } = useChatScroll({
    containerRef,
    isFetchingNextPage,
  });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || allMessages.length === 0) return;

    if (isInitialLoad) {
      setIsInitialLoad(false);
      container.scrollTop = container.scrollHeight;
      return;
    }

    if (isUserAtBottom) {
      requestAnimationFrame(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
      });
    }
  }, [allMessages.length, isUserAtBottom, isInitialLoad, setIsInitialLoad]);

  if (status === "pending") {
    return (
      <div className="flex flex-1 items-center justify-center bg-white dark:bg-[var(--nexus-main)]">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-1 items-center justify-center bg-white text-red-500 dark:bg-[var(--nexus-main)]">
        Đã có lỗi khi tải tin nhắn
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-1 flex-col overflow-y-auto bg-white py-3 scrollbar-thin dark:bg-[var(--nexus-main)]"
    >
      {/* Welcome */}
      {!hasNextPage && allMessages.length === 0 && (
        <div className="px-4">
          <ChatWelcome type={type} name={channelName} />
        </div>
      )}

      {/* Load more */}
      {hasNextPage && (
        <div ref={loadMoreRef} className="flex justify-center py-3">
          {isFetchingNextPage && (
            <Loader2 className="h-6 w-6 text-zinc-500 animate-spin" />
          )}
        </div>
      )}

      {/* Messages - Flexbox with gap */}
      <div className="flex flex-col">
        {allMessages.map((message, index) => {
          const previousMessage = index > 0 ? allMessages[index - 1] : null;

          const isFirstInGroup =
            !previousMessage ||
            getMessageProfileId(previousMessage) !==
            getMessageProfileId(message) ||
            new Date(message.createdAt).getTime() -
            new Date(previousMessage.createdAt).getTime() >
            FIVE_MINUTES_IN_MS;

          return (
            <ChatItem
              key={message.id}
              message={message}
              isFirstInGroup={isFirstInGroup}
              type={type}
              currentProfileId={currentProfileId}
            />
          );
        })}
        <div ref={bottomRef} />
      </div>
    </div>
  );
};
