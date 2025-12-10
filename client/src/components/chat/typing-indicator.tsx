"use client";

import { useSocket } from "@/components/providers/socket-provider";
import { SOCKET_EVENTS } from "@/lib/constants";
import { useEffect, useState } from "react";

interface TypingIndicatorProps {
  channelId: string;
}

export const TypingIndicator = ({ channelId }: TypingIndicatorProps) => {
  const { socket } = useSocket();
  // State vẫn lưu một danh sách các socket ID từ các client khác
  const [typingSocketIds, setTypingSocketIds] = useState<string[]>([]);

  useEffect(() => {
    if (!socket) return;

    const handleUserTyping = ({
      socketId,
      channelId: eventChannelId,
    }: {
      socketId: string;
      channelId: string;
    }) => {
      // Chỉ xử lý sự kiện cho kênh hiện tại
      if (eventChannelId === channelId) {
        setTypingSocketIds((prev) => [...new Set([...prev, socketId])]);
      }
    };

    const handleUserStoppedTyping = ({
      socketId,
      channelId: eventChannelId,
    }: {
      socketId: string;
      channelId: string;
    }) => {
      if (eventChannelId === channelId) {
        setTypingSocketIds((prev) => prev.filter((id) => id !== socketId));
      }
    };

    socket.on(SOCKET_EVENTS.userTyping, handleUserTyping);
    socket.on(SOCKET_EVENTS.userStoppedTyping, handleUserStoppedTyping);

    return () => {
      socket.off(SOCKET_EVENTS.userTyping, handleUserTyping);
      socket.off(SOCKET_EVENTS.userStoppedTyping, handleUserStoppedTyping);
    };
  }, [socket, channelId]);

  // Lọc ra socket ID của chính client này (nếu có)
  // Mặc dù backend đã loại trừ, bước này đảm bảo an toàn tuyệt đối
  // và xử lý trường hợp mở nhiều tab.
  const otherTypingUsers = typingSocketIds.filter((id) => id !== socket?.id);

  // Nếu không có ai KHÁC đang gõ, không hiển thị gì cả
  if (otherTypingUsers.length === 0) {
    return null;
  }

  // Logic hiển thị vẫn đơn giản
  const text = "Someone is typing...";

  return (
    <div className="h-6 px-4 text-xs text-zinc-500 dark:text-zinc-400 animate-pulse">
      {text}
    </div>
  );
};
