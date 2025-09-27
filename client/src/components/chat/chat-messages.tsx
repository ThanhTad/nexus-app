// client/src/components/chat/chat-messages.tsx
"use client";

import { useChatSocket } from "@/hooks/use-chat-socket";
import { MessageWithMemberWithProfile } from "@/types";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { useInView } from "react-intersection-observer";
import { useApiClient } from "@/hooks/use-api-client";
import { FIVE_MINUTES_IN_MS } from "@/lib/constants";
import { ChatItem } from "./chat-item";
import { ChatWelcome } from "./chat-welcome";
import { useSocket } from "@/components/providers/socket-provider";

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
  const { socket } = useSocket();
  const apiClient = useApiClient();
  const queryKey = ["chat", chatId];

  // Xác định các key cho socket dựa trên type
  let addKey: string;
  let updateKey: string;

  if (type === "channel") {
    addKey = `chat:${chatId}:messages`;
    updateKey = `chat:${chatId}:messages:update`;
  } else {
    // Dựa trên backend, sự kiện là 'newDirectMessage'
    addKey = `newDirectMessage`;
    // Giả định không có sự kiện update cho DM, dùng key giả
    updateKey = `directMessage:update:${chatId}`;
  }

  // Hook này sẽ lắng nghe các key đã xác định
  useChatSocket({ addKey, updateKey, queryKey });

  // Thêm logic để join room cho conversation
  useEffect(() => {
    if (!socket) return;

    if (type === "conversation") {
      socket.emit("joinConversation", { conversationId: chatId });

      return () => {
        // Optional: emit sự kiện leave nếu backend có
      };
    }
  }, [socket, chatId, type]);

  const { ref: loadMoreRef, inView } = useInView();
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const { data, fetchNextPage, hasNextPage, isFetchingNextPage, status } =
    useInfiniteQuery({
      queryKey,
      queryFn: async ({ pageParam = undefined }) => {
        // URL động
        const url =
          type === "channel"
            ? `/api/channels/${chatId}/messages`
            : `/api/conversations/${chatId}/messages`;
        const res = await apiClient.get(url, {
          params: { cursor: pageParam },
        });
        return res.data;
      },
      getNextPageParam: (lastPage) => lastPage?.nextCursor,
      initialPageParam: undefined,
    });

  // Khi load thêm page cũ
  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // Theo dõi vị trí scroll
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const handleScroll = () => {
      const threshold = 50;
      const atBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        threshold;
      setIsUserAtBottom(atBottom);
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  // Giữ nguyên scroll khi load thêm tin nhắn cũ
  const prevScrollHeightRef = useRef<number>(0);
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (isFetchingNextPage) {
      prevScrollHeightRef.current = container.scrollHeight;
    } else if (prevScrollHeightRef.current > 0) {
      const diff = container.scrollHeight - prevScrollHeightRef.current;
      if (diff > 0) {
        container.scrollTop += diff;
        prevScrollHeightRef.current = 0;
      }
    }
  }, [isFetchingNextPage, data]);

  // Auto-scroll cho lần load đầu và tin nhắn
  const latestPageLength = data?.pages?.[0]?.items?.length;
  useEffect(() => {
    if (!data?.pages?.[0]?.items) return;
    const container = containerRef.current;
    if (!container) return;
    if (isInitialLoad) {
      setIsInitialLoad(false);
      setTimeout(
        () => bottomRef.current?.scrollIntoView({ behavior: "instant" }),
        0
      );
      return;
    }
    if (isUserAtBottom) {
      setTimeout(
        () => bottomRef.current?.scrollIntoView({ behavior: "smooth" }),
        0
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latestPageLength, isUserAtBottom, isInitialLoad]);

  const allMessages =
    data?.pages
      .slice()
      .reverse()
      .flatMap((page) => page.items.slice().reverse()) ?? [];

  if (status === "pending") {
    return (
      <div className="flex flex-1 justify-center items-center">
        <Loader2 className="h-7 w-7 text-zinc-500 animate-spin" />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="flex flex-1 justify-center items-center">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Something went wrong!
        </p>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex-1 flex flex-col py-4 overflow-y-auto"
    >
      {hasNextPage && (
        <div ref={loadMoreRef} className="flex justify-center">
          {isFetchingNextPage ? (
            <Loader2 className="h-6 w-6 text-zinc-500 animate-spin my-4" />
          ) : (
            <button
              onClick={() => fetchNextPage()}
              className="text-xs text-zinc-500 hover:text-zinc-600 dark:text-zinc-400 dark:hover:text-zinc-300 transition my-4"
            >
              Load previous messages
            </button>
          )}
        </div>
      )}

      {!hasNextPage && <ChatWelcome type={type} name={channelName} />}

      <div className="flex flex-col">
        {allMessages.map(
          (message: MessageWithMemberWithProfile, index: number) => {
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
          }
        )}
      </div>

      <div ref={bottomRef} />
    </div>
  );
};
