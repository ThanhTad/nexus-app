import { useEffect } from "react";
import { useQueryClient, QueryKey, InfiniteData } from "@tanstack/react-query";
import { useSocket } from "@/components/providers/socket-provider";
import { MessageWithMemberWithProfile, PaginatedResponse } from "@/types";

interface ChatSocketProps {
  addKey: string;
  updateKey: string;
  queryKey: QueryKey;
}

export const useChatSocket = ({
  addKey,
  updateKey,
  queryKey,
}: ChatSocketProps) => {
  const { socket } = useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    type QueryData = InfiniteData<
      PaginatedResponse<MessageWithMemberWithProfile>
    >;

    const handleUpdate = (message: MessageWithMemberWithProfile) => {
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

    const handleAdd = (message: MessageWithMemberWithProfile) => {
      // Log 1: Kiểm tra xem hàm có được gọi và nhận được tin nhắn mới không
      console.log("SOCKET: Received new message:", message);

      queryClient.setQueryData<QueryData>(queryKey, (oldData) => {
        // Log 2: Xem dữ liệu cache cũ trước khi cập nhật
        console.log("SOCKET: Old data cache:", oldData);

        if (!oldData || !oldData.pages || oldData.pages.length === 0) {
          return {
            pages: [{ items: [message], nextCursor: null }],
            pageParams: [null],
          };
        }

        const newPages = [...oldData.pages];

        const firstPage = newPages[0];

        newPages[0] = {
          ...firstPage,
          items: [message, ...newPages[0].items],
        };
        const newData = {
          ...oldData,
          pages: newPages,
        };

        // Log 3: Xem dữ liệu cache mới sẽ được set
        console.log("SOCKET: New data to be set:", newData);

        return newData;
      });
    };

    socket.on(updateKey, handleUpdate);
    socket.on(addKey, handleAdd);

    return () => {
      socket.off(updateKey, handleUpdate);
      socket.off(addKey, handleAdd);
    };
  }, [socket, queryClient, queryKey, addKey, updateKey]);
};
