"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useSocket } from "./socket-provider";
import { SOCKET_EVENTS } from "@/lib/constants";

type PresenceContextType = {
  onlineUserIds: Set<string>;
  isUserOnline: (userId: string) => boolean;
};

const PresenceContext = createContext<PresenceContextType>({
  onlineUserIds: new Set(),
  isUserOnline: () => false,
});

export const usePresence = () => useContext(PresenceContext);

export const PresenceProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { socket } = useSocket();
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!socket) return;

    const requestInitialPresence = () => {
      socket.emit(SOCKET_EVENTS.getInitialPresence);
    };

    // 1. Nhận toàn bộ danh sách khi vừa connect
    const handleInitialUsers = (userIds: string[]) => {
      setOnlineUserIds(new Set(userIds));
    };

    // 2. Lắng nghe và cập nhật Delta (Chỉ thêm/xóa 1 user)
    const handleStatusChange = (payload: { userId: string; status: "online" | "offline" }) => {
      setOnlineUserIds((prev) => {
        const newSet = new Set(prev);
        if (payload.status === "online") {
          newSet.add(payload.userId);
        } else {
          newSet.delete(payload.userId);
        }
        return newSet;
      });
    };

    // 3. Reset danh sách khi client bị mất kết nối (rớt mạng)
    const handleDisconnect = () => {
      setOnlineUserIds(new Set());
    };

    // Đăng ký lắng nghe sự kiện
    socket.on("connect", requestInitialPresence);
    socket.on(SOCKET_EVENTS.initialOnlineUsers, handleInitialUsers);
    socket.on(SOCKET_EVENTS.userStatusChange, handleStatusChange);
    socket.on("disconnect", handleDisconnect);

    requestInitialPresence();
    const retryTimeout = window.setTimeout(requestInitialPresence, 750);

    return () => {
      // Dọn dẹp sự kiện khi component unmount
      window.clearTimeout(retryTimeout);
      socket.off("connect", requestInitialPresence);
      socket.off(SOCKET_EVENTS.initialOnlineUsers, handleInitialUsers);
      socket.off(SOCKET_EVENTS.userStatusChange, handleStatusChange);
      socket.off("disconnect", handleDisconnect);
    };
  }, [socket]);

  const contextValue: PresenceContextType = {
    onlineUserIds,
    isUserOnline: (userId: string) => onlineUserIds.has(userId),
  };

  return (
    <PresenceContext.Provider value={contextValue}>
      {children}
    </PresenceContext.Provider>
  );
};
