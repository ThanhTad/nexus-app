"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useWebRTC } from "@/hooks/webrtc/useWebRTC";
import {
  Maximize2,
  Monitor,
  MonitorOff,
  Pin,
  ScreenShare,
  User,
  Video,
  VideoOff,
} from "lucide-react";
import { VideoStream } from "./video-stream";
import { useSocket } from "@/components/providers/socket-provider";
import { cn } from "@/lib/utils";

type Participant = {
  id: string;
  stream: MediaStream;
  isLocal: boolean;
};

const MediaGrid = () => {
  const {
    isCameraOn,
    toggleCamera,
    localCameraStream,
    remoteCameraStreams,
    isScreenSharing,
    toggleScreen,
    localScreenStream,
    remoteScreenStreams,
    speakingUsers,
  } = useWebRTC();

  const { socket } = useSocket();
  const localId = socket?.id || "local";

  const [activeTab, setActiveTab] = useState<"camera" | "screen">("camera");
  const [pinnedId, setPinnedId] = useState<string | null>(null);
  const [autoSpeakerId, setAutoSpeakerId] = useState<string | null>(null);

  // 1. TỔNG HỢP DANH SÁCH PARTICIPANTS
  const participants = useMemo<Participant[]>(() => {
    const list: Participant[] = [];
    if (activeTab === "camera") {
      if (isCameraOn && localCameraStream) {
        list.push({ id: localId, stream: localCameraStream, isLocal: true });
      }
      Object.entries(remoteCameraStreams).forEach(([id, stream]) => {
        list.push({ id, stream, isLocal: false });
      });
    } else {
      if (isScreenSharing && localScreenStream) {
        list.push({ id: localId, stream: localScreenStream, isLocal: true });
      }
      Object.entries(remoteScreenStreams).forEach(([id, stream]) => {
        list.push({ id, stream, isLocal: false });
      });
    }
    return list;
  }, [
    activeTab,
    isCameraOn,
    localCameraStream,
    remoteCameraStreams,
    isScreenSharing,
    localScreenStream,
    remoteScreenStreams,
    localId,
  ]);

  // 2. LOGIC TỰ ĐỘNG CHUYỂN TIÊU ĐIỂM (AUTO SPOTLIGHT)
  useEffect(() => {
    if (speakingUsers.size > 0) {
      // Lấy người đang nói đầu tiên (Hoặc bạn có thể tối ưu ưu tiên người mới nói)
      const currentSpeaker = Array.from(speakingUsers)[0];
      // Chỉ tự động chuyển nếu người dùng không ghim thủ công
      if (!pinnedId) {
        setAutoSpeakerId(currentSpeaker);
      }
    }
  }, [speakingUsers, pinnedId]);

  // 3. XÁC ĐỊNH NGƯỜI LÀM TRUNG TÂM (HERO)
  const heroParticipant = useMemo(() => {
    if (participants.length === 0) return null;
    if (participants.length === 1) return participants[0];

    // Ưu tiên 1: Ghim thủ công
    if (pinnedId) {
      const p = participants.find((p) => p.id === pinnedId);
      if (p) return p;
    }
    // Ưu tiên 2: Người đang nói
    if (autoSpeakerId) {
      const p = participants.find((p) => p.id === autoSpeakerId);
      if (p) return p;
    }
    // Ưu tiên 3: Mặc định lấy người đầu tiên
    return participants[0];
  }, [participants, pinnedId, autoSpeakerId]);

  // Những người còn lại làm Thumbnail
  const thumbnails = useMemo(() => {
    if (!heroParticipant) return [];
    return participants.filter((p) => p.id !== heroParticipant.id);
  }, [participants, heroParticipant]);

  const activeLabel = activeTab === "camera" ? "camera" : "screen";

  // UI Component cho từng khung Video
  const ParticipantCard = ({
    p,
    isHero = false,
  }: {
    p: Participant;
    isHero?: boolean;
  }) => {
    const isSpeaking = speakingUsers.has(p.id);

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={() => {
          // Bấm vào thumbnail để ghim, bấm vào hero để bỏ ghim
          if (isHero && pinnedId === p.id) setPinnedId(null);
          else if (!isHero) setPinnedId(p.id);
        }}
        className={cn(
          "group relative cursor-pointer overflow-hidden rounded-2xl bg-black transition-all duration-300",
          isHero ? "h-full w-full" : "h-28 w-44 shrink-0 rounded-xl",
          isSpeaking
            ? "ring-2 ring-emerald-400 shadow-[0_0_24px_rgba(52,211,153,0.22)]"
            : "ring-1 ring-white/10 hover:ring-white/25"
        )}
      >
        <VideoStream
          stream={p.stream}
          isMuted={p.isLocal}
          className="h-full w-full object-contain"
        />

        {/* Name Label */}
        <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-md border border-white/10 bg-black/70 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-md">
          {p.isLocal ? "You" : "Remote User"}
          {pinnedId === p.id && (
            <span className="inline-flex items-center gap-1 text-[10px] uppercase text-zinc-300">
              <Pin className="h-3 w-3" />
              Pinned
            </span>
          )}
        </div>
        {!isHero && (
          <div className="absolute right-2 top-2 rounded-md bg-black/60 p-1 text-white opacity-0 transition group-hover:opacity-100">
            <Maximize2 className="h-3.5 w-3.5" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-full w-full min-w-0 flex-col gap-4 text-zinc-100">
      <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-white">Voice stage</p>
          <p className="text-xs text-zinc-400">
            Viewing {activeLabel} streams
          </p>
        </div>

        <div className="flex rounded-lg border border-white/10 bg-black/20 p-1">
          <button
            onClick={() => setActiveTab("camera")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition",
              activeTab === "camera"
                ? "bg-white/10 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <Video className="h-4 w-4" />
            Cameras
          </button>
          <button
            onClick={() => setActiveTab("screen")}
            className={cn(
              "inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition",
              activeTab === "screen"
                ? "bg-white/10 text-white shadow-sm"
                : "text-zinc-400 hover:text-zinc-200"
            )}
          >
            <ScreenShare className="h-4 w-4" />
            Screens
          </button>
        </div>
      </div>

      {/* 🎥 LAYOUT GRID (SPOTLIGHT) */}
      <div className="flex min-h-0 flex-1 flex-col gap-4">
        {participants.length === 0 ? (
          // Trạng thái trống
          <div className="flex flex-1 flex-col items-center justify-center rounded-3xl border border-dashed border-white/10 bg-[#24262b] px-6 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/[0.06] text-zinc-400">
              <User className="h-9 w-9" />
            </div>
            <p className="text-base font-semibold text-zinc-200">
              No one is sharing {activeTab} right now
            </p>
            <p className="mt-1 max-w-sm text-sm text-zinc-500">
              Turn on your {activeTab === "camera" ? "camera" : "screen"} to start the visual conversation.
            </p>
          </div>
        ) : (
          <>
            {/* 🌟 MÀN HÌNH CHÍNH (HERO) */}
            {heroParticipant && (
              <div className="relative min-h-0 flex-1">
                <ParticipantCard p={heroParticipant} isHero />
              </div>
            )}

            {/* 🎞 THUMBNAILS (Dải cuộn bên dưới) */}
            {thumbnails.length > 0 && (
              <div className="flex h-32 shrink-0 gap-3 overflow-x-auto pb-2 scrollbar-thin">
                {thumbnails.map((p) => (
                  <ParticipantCard key={p.id} p={p} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div className="mx-auto flex max-w-full shrink-0 flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/10 bg-[#111214]/90 p-2 shadow-2xl backdrop-blur">
        <button
          onClick={toggleCamera}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-zinc-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60",
            isCameraOn && "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
          )}
        >
          {isCameraOn ? <VideoOff className="h-4 w-4" /> : <Video className="h-4 w-4" />}
          {isCameraOn ? "Stop video" : "Start video"}
        </button>

        <button
          onClick={toggleScreen}
          className={cn(
            "inline-flex h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold text-zinc-200 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60",
            isScreenSharing && "bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
          )}
        >
          {isScreenSharing ? <MonitorOff className="h-4 w-4" /> : <Monitor className="h-4 w-4" />}
          {isScreenSharing ? "Stop share" : "Share screen"}
        </button>
      </div>
    </div>
  );
};

export default MediaGrid;
