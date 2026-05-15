"use client";

import { useWebRTCStore } from "@/hooks/webrtc/store";
import { useWebRTC } from "@/hooks/webrtc/useWebRTC";
import type { WebRTCErrorType } from "@/hooks/webrtc/types";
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
  const error = useWebRTCStore((state) => state.error);
  const clearError = useWebRTCStore((state) => state.clearError);
  const { leaveVoiceChannel } = useWebRTC();

  if (!error) {
    return null;
  }

  const message = errorMessages[error] || "An unknown error occurred.";

  const handleDismiss = () => {
    if (error === "DEVICE_PERMISSION_DENIED") {
      clearError();
    } else {
      leaveVoiceChannel();
      clearError();
    }
  };

  return (
    <div className="fixed bottom-4 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 items-center gap-x-4 rounded-xl border border-rose-500/20 bg-[#111214] p-4 text-white shadow-2xl">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-300">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Voice connection issue</p>
        <p className="text-sm text-zinc-300">{message}</p>
      </div>
      <Button
        onClick={handleDismiss}
        variant="destructive"
        size="sm"
        className="ml-auto bg-rose-600 hover:bg-rose-700"
      >
        Dismiss
      </Button>
    </div>
  );
};
