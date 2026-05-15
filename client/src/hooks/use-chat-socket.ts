import { useEffect } from "react";
import { useQueryClient, QueryKey, InfiniteData } from "@tanstack/react-query";
import { useSocket } from "@/components/providers/socket-provider";
import {
  DirectMessage,
  MessageWithMemberWithProfile,
  PaginatedResponse,
} from "@/types";

interface ChatSocketProps {
  addKey: string;
  updateKey: string;
  queryKey: QueryKey;
  chatId: string;
  type: "channel" | "conversation";
}

export const useChatSocket = ({
  addKey,
  updateKey,
  queryKey,
  chatId,
  type,
}: ChatSocketProps) => {
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    if (type === "channel") {
      socket.emit("joinChannel", chatId);
    } else if (type === "conversation") {
      socket.emit("joinConversation", { conversationId: chatId });
    }

    type ChatSocketMessage = MessageWithMemberWithProfile | DirectMessage;
    type QueryData = InfiniteData<PaginatedResponse<ChatSocketMessage>>;

    const handleUpdate = (message: ChatSocketMessage) => {
      queryClient.setQueryData<QueryData>(queryKey, (oldData) => {
        if (!oldData) return oldData;

        const newPages = oldData.pages.map((page) => ({
          ...page,
          items: page.items.map((item) =>
            item.id === message.id ? message : item
          ),
        }));

        return { ...oldData, pages: newPages };
      });
    };

    const handleAdd = (message: ChatSocketMessage) => {
      queryClient.setQueryData<QueryData>(queryKey, (oldData) => {
        if (!oldData || !oldData.pages || oldData.pages.length === 0) {
          return {
            pages: [{ items: [message], nextCursor: null }],
            pageParams: [null],
          };
        }

        const newPages = [...oldData.pages];

        const firstPage = newPages[0];
        if (firstPage.items.some((item) => item.id === message.id)) {
          return oldData;
        }

        newPages[0] = {
          ...firstPage,
          items: [message, ...firstPage.items],
        };
        const newData = {
          ...oldData,
          pages: newPages,
        };

        return newData;
      });
    };

    socket.on(updateKey, handleUpdate);
    socket.on(addKey, handleAdd);

    return () => {
      socket.off(updateKey, handleUpdate);
      socket.off(addKey, handleAdd);
    };
  }, [socket, queryClient, queryKey, addKey, updateKey, chatId, type]);
};
