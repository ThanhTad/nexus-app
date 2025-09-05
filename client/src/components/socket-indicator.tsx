"use client";

import { useSocket } from "@/components/providers/socket-provider";
import { Badge } from "@/components/ui/badge";

export const SocketIndicator = () => {
  // Lấy trạng thái isConnected từ context
  const { isConnected } = useSocket();

  // Nếu đang kết nối lại hoặc mất kết nối
  if (!isConnected) {
    return (
      <Badge variant="outline" className="bg-yellow-600 text-white border-none">
        Fallback: Polling for updates
      </Badge>
    );
  }

  // Nếu kết nối thành công
  return (
    <Badge variant="outline" className="bg-emerald-600 text-white border-none">
      Live
    </Badge>
  );
};
