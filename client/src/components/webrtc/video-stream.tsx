// src/components/webrtc/video-stream.tsx

"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface VideoStreamProps {
  stream: MediaStream;
  isMuted?: boolean;
  className?: string;
}

// Sử dụng React.memo để ngăn re-render không cần thiết nếu props không đổi
export const VideoStream = React.memo(
  ({ stream, isMuted = false, className }: VideoStreamProps) => {
    const videoRef = useRef<HTMLVideoElement | null>(null);

    // useEffect sẽ xử lý việc gán srcObject một cách an toàn
    // Nó chỉ chạy lại khi prop 'stream' thay đổi, không phải mỗi lần component cha render
    useEffect(() => {
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    }, [stream]);

    return (
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isMuted}
        className={cn(
          "h-full w-full bg-black object-cover",
          className
        )}
      />
    );
  }
);

// Thêm displayName để dễ debug
VideoStream.displayName = "VideoStream";
