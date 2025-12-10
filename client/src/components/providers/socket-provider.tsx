"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { io as ClientIO, Socket } from "socket.io-client";
import { useAuth } from "@clerk/nextjs";

type SocketContextType = {
  socket: Socket | null;
  isConnected: boolean;
};

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const { isSignedIn, getToken } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    if (!isSignedIn) return;

    let socketInstance: Socket;

    const connectSocket = async () => {
      try {
        const token = await getToken();
        const backendUrl = process.env.NEXT_PUBLIC_API_URL;

        socketInstance = ClientIO(backendUrl, {
          auth: { token },
          transports: ["websocket"],
        });

        socketInstance.on("connect", () => {
          setIsConnected(true);
          console.log("🔌 Socket connected:", socketInstance.id);
        });

        socketInstance.on("disconnect", () => {
          setIsConnected(false);
          console.log("❌ Socket disconnected");
        });

        setSocket(socketInstance);
      } catch (err) {
        console.error("⚠️ Socket connection error:", err);
      }
    };

    connectSocket();

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
        console.log("🛑 Socket disconnected on cleanup");
      }
    };
  }, [isSignedIn, getToken]);

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};
