"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { io as ClientIO, Socket } from "socket.io-client";
import { useAuth } from "@clerk/nextjs";
import { toast } from "sonner";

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

  const heartbeatIntervalRef = useRef<NodeJS.Timeout | null>(null);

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

          if (heartbeatIntervalRef.current) {
            clearInterval(heartbeatIntervalRef.current);
          }
          heartbeatIntervalRef.current = setInterval(() => {
            socketInstance.emit("heartbeat");
          }, 30000);
        });

        socketInstance.on("messageError", (data: { message: string }) => {
          toast.error(data.message, {
            style: {
              backgroundColor: "#ef4444",
              color: "#fff",
              border: "none",
            },
          });
        });

        socketInstance.on("disconnect", () => {
          setIsConnected(false);
          console.log("❌ Socket disconnected");

          if (heartbeatIntervalRef.current) {
            clearInterval(heartbeatIntervalRef.current);
          }
        });

        setSocket(socketInstance);
      } catch (err) {
        console.error("⚠️ Socket connection error:", err);
      }
    };

    connectSocket();

    return () => {
      if (heartbeatIntervalRef.current) {
        clearInterval(heartbeatIntervalRef.current);
      }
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
