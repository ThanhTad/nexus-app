"use client";

import React, { useEffect, useRef, useState } from "react";
import { useWebRTC } from "@/components/providers/webrtc-provider";
import { Button } from "@/components/ui/button";
import { Video, VideoOff, Monitor, MonitorOff } from "lucide-react";

const MediaGrid = () => {
  const {
    isCameraOn,
    toggleCamera,
    localCameraStream,
    remoteCameraStreams,

    isScreenSharing,
    startScreenSharing,
    stopScreenSharing,
    localScreenStream,
    remoteScreenStreams,
  } = useWebRTC();

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localScreenRef = useRef<HTMLVideoElement | null>(null);

  const [activeTab, setActiveTab] = useState<"camera" | "screen">("camera");

  // Hiển thị camera local
  useEffect(() => {
    if (!localVideoRef.current) return;
    if (isCameraOn && localCameraStream) {
      localVideoRef.current.srcObject = localCameraStream;
    } else {
      if (localVideoRef.current) localVideoRef.current.srcObject = null;
    }
  }, [isCameraOn, localCameraStream]);

  // Hiển thị screen share local
  useEffect(() => {
    if (!localScreenRef.current) return;
    if (isScreenSharing && localScreenStream) {
      localScreenRef.current.srcObject = localScreenStream;
    } else {
      if (localScreenRef.current) localScreenRef.current.srcObject = null;
    }
  }, [isScreenSharing, localScreenStream]);

  return (
    <div className="flex flex-col gap-4 w-full h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2">
        {/* Camera button */}
        <Button
          onClick={toggleCamera}
          variant={isCameraOn ? "destructive" : "default"}
        >
          {isCameraOn ? (
            <VideoOff className="w-5 h-5" />
          ) : (
            <Video className="w-5 h-5" />
          )}
          <span className="ml-2">
            {isCameraOn ? "Turn off Camera" : "Turn on Camera"}
          </span>
        </Button>

        {/* Screen share button */}
        <Button
          onClick={isScreenSharing ? stopScreenSharing : startScreenSharing}
          variant={isScreenSharing ? "destructive" : "default"}
        >
          {isScreenSharing ? (
            <MonitorOff className="w-5 h-5" />
          ) : (
            <Monitor className="w-5 h-5" />
          )}
          <span className="ml-2">
            {isScreenSharing ? "Stop Sharing" : "Share Screen"}
          </span>
        </Button>

        {/* Tab Switch */}
        <div className="ml-auto flex gap-2">
          <Button
            onClick={() => setActiveTab("camera")}
            variant={activeTab === "camera" ? "default" : "outline"}
          >
            Camera
          </Button>
          <Button
            onClick={() => setActiveTab("screen")}
            variant={activeTab === "screen" ? "default" : "outline"}
          >
            Screen
          </Button>
        </div>
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {activeTab === "camera" && (
          <>
            {/* Local camera */}
            {isCameraOn && (
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="rounded-xl bg-black w-full h-40 object-cover border border-gray-700"
              />
            )}
            {/* Remote cameras */}
            {Object.entries(remoteCameraStreams).map(([id, stream]) => (
              <video
                key={id}
                autoPlay
                playsInline
                ref={(el) => {
                  if (el) el.srcObject = stream;
                }}
                className="rounded-xl bg-black w-full h-40 object-cover border border-gray-700"
              />
            ))}
          </>
        )}

        {activeTab === "screen" && (
          <>
            {/* Local screen */}
            {isScreenSharing && (
              <video
                ref={localScreenRef}
                autoPlay
                muted
                playsInline
                className="rounded-xl bg-black w-full h-60 object-cover border border-gray-700"
              />
            )}
            {/* Remote screens */}
            {Object.entries(remoteScreenStreams).map(([id, stream]) => (
              <video
                key={id}
                autoPlay
                playsInline
                ref={(el) => {
                  if (el) el.srcObject = stream;
                }}
                className="rounded-xl bg-black w-full h-60 object-cover border border-gray-700"
              />
            ))}
          </>
        )}
      </div>
    </div>
  );
};

export default MediaGrid;
