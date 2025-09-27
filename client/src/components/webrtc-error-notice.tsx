"use client";

import {
  useWebRTC,
  WebRTCErrorType,
} from "@/components/providers/webrtc-provider";
import { AlertTriangle } from "lucide-react";
import { Button } from "./ui/button";

const errorMessages: Record<WebRTCErrorType & string, string> = {
  DEVICE_PERMISSION_DENIED:
    "Microphone access was denied. Please check your browser settings.",
  CONNECTION_FAILED: "Failed to connect to voice chat. Trying to reconnect...",
  SIGNALING_ERROR:
    "A signaling error occurred. Please try rejoining the channel.",
};

export const WebRTCErrorNotice = () => {
  const { error, clearError, leaveVoiceChannel } = useWebRTC();

  if (!error) {
    return null;
  }

  const message = errorMessages[error] || "An unknown error occurred.";

  const handleDismiss = () => {
    // Nếu là lỗi quyền, chỉ xóa thông báo
    if (error === "DEVICE_PERMISSION_DENIED") {
      clearError();
    } else {
      // Nếu là lỗi kết nối, rời khỏi kênh để reset
      leaveVoiceChannel();
      clearError();
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-red-500 text-white p-4 rounded-lg shadow-lg flex items-center gap-x-4 z-50">
      <AlertTriangle className="h-6 w-6" />
      <div className="flex flex-col">
        <p className="font-bold">Voice Chat Error</p>
        <p className="text-sm">{message}</p>
      </div>
      <Button
        onClick={handleDismiss}
        variant="destructive"
        size="sm"
        className="ml-auto bg-red-700 hover:bg-red-800"
      >
        Dismiss
      </Button>
    </div>
  );
};
