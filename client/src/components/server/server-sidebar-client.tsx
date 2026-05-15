"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import {
  Mic,
  MicOff,
  Headset,
  HeadphoneOff,
  MonitorUp,
  MonitorX,
  PhoneOff,
  Video,
  VideoOff,
  Gamepad2,
} from "lucide-react";

import { Profile } from "@/types";
import { ActionTooltip } from "../action-tooltip";
import { useWebRTC } from "@/hooks/webrtc/useWebRTC";
import { cn } from "@/lib/utils";

interface ServerProfileSectionProps {
  profile: Profile;
}

export const ServerProfileSection = ({
  profile,
}: ServerProfileSectionProps) => {
  const { isLoaded, isSignedIn } = useUser();
  const {
    isMuted,
    isDeafened,
    toggleMute,
    toggleDeafen,
    activeChannelId,
    isScreenSharing,
    toggleScreen,
    leaveVoiceChannel,
    isCameraOn,
    toggleCamera,
  } = useWebRTC();

  const isInVoiceChannel = !!activeChannelId;

  if (!isLoaded || !isSignedIn) return null;

  return (
    <div>
      {isInVoiceChannel ? (
        // --- Voice Connected layout ---
        <div className="flex flex-col gap-2 rounded-xl border border-emerald-500/15 bg-zinc-200/70 p-3 shadow-sm dark:bg-[#1f2125]">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-500 dark:text-emerald-400">
                Voice Connected
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {profile.name}&apos;s channel
              </span>
            </div>
            <ActionTooltip label="Disconnect" side="top">
              <button
                onClick={leaveVoiceChannel}
                className="rounded-md p-2 transition hover:bg-rose-500/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/60"
              >
                <PhoneOff className="h-4 w-4 text-rose-500" />
              </button>
            </ActionTooltip>
          </div>

          {/* Control buttons row */}
          <div className="mt-2 grid grid-cols-5 gap-1">
            {/* Mute */}
            <ActionTooltip label={isMuted ? "Unmute" : "Mute"} side="top">
              <button
                onClick={toggleMute}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isMuted && "bg-rose-500/20",
                )}
              >
                {isMuted ? (
                  <MicOff className="h-5 w-5 text-rose-500" />
                ) : (
                  <Mic className="h-5 w-5" />
                )}
              </button>
            </ActionTooltip>

            {/* Camera */}
            <ActionTooltip
              label={isCameraOn ? "Turn off camera" : "Turn on camera"}
              side="top"
            >
              <button
                onClick={toggleCamera}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isCameraOn && "bg-emerald-500/20",
                )}
              >
                {isCameraOn ? (
                  <VideoOff className="h-5 w-5 text-rose-500" />
                ) : (
                  <Video className="h-5 w-5" />
                )}
              </button>
            </ActionTooltip>

            {/* Gamepad */}
            <ActionTooltip label="Start activity / Game" side="top">
              <button className="rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10">
                <Gamepad2 className="h-5 w-5" />
              </button>
            </ActionTooltip>

            {/* Screen share */}
            <ActionTooltip
              label={isScreenSharing ? "Stop sharing" : "Share screen"}
              side="top"
            >
              <button
                onClick={toggleScreen}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isScreenSharing && "bg-emerald-500/20",
                )}
              >
                {isScreenSharing ? (
                  <MonitorX className="h-5 w-5 text-emerald-500" />
                ) : (
                  <MonitorUp className="h-5 w-5" />
                )}
              </button>
            </ActionTooltip>

            {/* Deafen */}
            <ActionTooltip
              label={isDeafened ? "Undeafen" : "Deafen"}
              side="top"
            >
              <button
                onClick={toggleDeafen}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isDeafened && "bg-rose-500/20",
                )}
              >
                {isDeafened ? (
                  <HeadphoneOff className="h-5 w-5 text-rose-500" />
                ) : (
                  <Headset className="h-5 w-5" />
                )}
              </button>
            </ActionTooltip>
          </div>
        </div>
      ) : (
        // --- Normal profile layout ---
        <div className="flex items-center justify-between rounded-xl bg-zinc-200/70 p-2 shadow-sm dark:bg-[#232428]">
          {/* Avatar + name */}
          <div className="flex items-center gap-x-2">
            <UserButton
              appearance={{
                elements: { avatarBox: "h-8 w-8" },
              }}
              userProfileUrl="/profile"
              userProfileMode="navigation"
            />
            <div className="flex flex-col">
              <span className="text-sm font-semibold leading-tight text-zinc-800 dark:text-zinc-100">
                {profile.name}
              </span>
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Online
              </span>
            </div>
          </div>

          {/* Always show mute/deafen */}
          <div className="flex items-center gap-x-1">
            <ActionTooltip label={isMuted ? "Unmute" : "Mute"} side="top">
              <button
                onClick={toggleMute}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isMuted && "bg-rose-500/20",
                )}
              >
                {isMuted ? (
                  <MicOff className="h-4 w-4 text-rose-500" />
                ) : (
                  <Mic className="h-4 w-4" />
                )}
              </button>
            </ActionTooltip>
            <ActionTooltip
              label={isDeafened ? "Undeafen" : "Deafen"}
              side="top"
            >
              <button
                onClick={toggleDeafen}
                className={cn(
                  "rounded-md p-2 transition hover:bg-zinc-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10",
                  isDeafened && "bg-rose-500/20",
                )}
              >
                {isDeafened ? (
                  <HeadphoneOff className="h-4 w-4 text-rose-500" />
                ) : (
                  <Headset className="h-4 w-4" />
                )}
              </button>
            </ActionTooltip>
          </div>
        </div>
      )}
    </div>
  );
};
