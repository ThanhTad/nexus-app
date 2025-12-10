"use client";

import { useChatSocket } from "@/hooks/use-chat-socket";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { useApiClient } from "@/hooks/use-api-client";
import { FIVE_MINUTES_IN_MS, QUERY_KEYS, SOCKET_EVENTS } from "@/lib/constants";

import { ChatItem } from "./chat-item";
import { ChatWelcome } from "./chat-welcome";
import { useChatScroll } from "@/hooks/use-chat-scroll";

interface ChatMessagesProps {
  chatId: string;
  channelName: string;
  type: "channel" | "conversation";
}

export const ChatMessages = ({
  chatId,
  channelName,
  type,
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

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } =
    useInfiniteQuery({
      queryKey,
      queryFn: async ({ pageParam = undefined }) => {
        const url =
          type === "channel"
            ? `/api/channels/${chatId}/messages`
            : `/api/conversations/${chatId}/messages`;
        const res = await apiClient.get(url, { params: { cursor: pageParam } });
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
      .flatMap((page) => page.items.slice().reverse());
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

  useEffect(() => {
    if (!containerRef.current) return;

    if (isInitialLoad && allMessages.length > 0) {
      setIsInitialLoad(false);
      setTimeout(() => {
        containerRef.current?.scrollTo({
          top: containerRef.current.scrollHeight,
          behavior: "auto",
        });
      });
    } else if (isUserAtBottom && allMessages.length > 0) {
      setTimeout(() => {
        containerRef.current?.scrollTo({
          top: containerRef.current.scrollHeight,
          behavior: "smooth",
        });
      });
    }
  }, [allMessages.length, isUserAtBottom, isInitialLoad, setIsInitialLoad]);

  if (status === "pending") {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-zinc-500" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex-1 flex items-center justify-center text-red-500">
        Đã có lỗi khi tải tin nhắn
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 flex flex-col py-4 overflow-y-auto scrollbar-thin"
    >
      {/* Welcome */}
      {!hasNextPage && allMessages.length === 0 && (
        <div className="px-4">
          <ChatWelcome type={type} name={channelName} />
        </div>
      )}

      {/* Load more */}
      {hasNextPage && (
        <div ref={loadMoreRef} className="flex justify-center py-2">
          {isFetchingNextPage && (
            <Loader2 className="h-6 w-6 text-zinc-500 animate-spin" />
          )}
        </div>
      )}

      {/* Messages - Flexbox with gap */}
      <div className="flex flex-col px-4">
        {allMessages.map((message, index) => {
          const previousMessage = index > 0 ? allMessages[index - 1] : null;

          const isFirstInGroup =
            !previousMessage ||
            previousMessage.member.id !== message.member.id ||
            new Date(message.createdAt).getTime() -
              new Date(previousMessage.createdAt).getTime() >
              FIVE_MINUTES_IN_MS;

          return (
            <ChatItem
              key={message.id}
              message={message}
              isFirstInGroup={isFirstInGroup}
            />
          );
        })}
      </div>
    </div>
  );
};
