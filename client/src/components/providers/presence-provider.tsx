"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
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
  const latestUserIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!socket) return;

    // Helper so sánh 2 Set có khác nhau không
    const isSetEqual = (a: Set<string>, b: Set<string>) => {
      if (a.size !== b.size) return false;
      for (const v of a) if (!b.has(v)) return false;
      return true;
    };

    // Event update từ server
    const handleUpdate = (userIds: string[]) => {
      const newSet = new Set(userIds);
      if (!isSetEqual(latestUserIdsRef.current, newSet)) {
        latestUserIdsRef.current = newSet;
        setOnlineUserIds(newSet);
      }
    };

    const handleDisconnect = () => {
      latestUserIdsRef.current = new Set();
      setOnlineUserIds(new Set());
    };

    socket.on(SOCKET_EVENTS.updateOnlineUsers, handleUpdate);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off(SOCKET_EVENTS.updateOnlineUsers, handleUpdate);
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
