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
import { useWebRTC } from "../providers/webrtc-provider";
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
    startScreenSharing,
    stopScreenSharing,
    leaveVoiceChannel,
    isCameraOn,
    toggleCamera,
  } = useWebRTC();

  const isInVoiceChannel = !!activeChannelId;

  if (!isLoaded || !isSignedIn) return null;

  return (
    <div className="p-2 border-t border-neutral-200 dark:border-neutral-800">
      {isInVoiceChannel ? (
        // --- Voice Connected layout ---
        <div className="bg-zinc-900/80 rounded-md p-3 flex flex-col gap-2">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[11px] uppercase font-semibold text-emerald-400">
                Voice Connected
              </span>
              <span className="text-xs text-zinc-400">
                {profile.name}&apos;s channel
              </span>
            </div>
            <ActionTooltip label="Disconnect" side="top">
              <button
                onClick={leaveVoiceChannel}
                className="p-2 hover:bg-rose-500/20 rounded-md"
              >
                <PhoneOff className="h-4 w-4 text-rose-500" />
              </button>
            </ActionTooltip>
          </div>

          {/* Control buttons row */}
          <div className="flex items-center justify-between mt-2">
            {/* Mute */}
            <ActionTooltip label={isMuted ? "Unmute" : "Mute"} side="top">
              <button
                onClick={toggleMute}
                className={cn(
                  "p-2 rounded-md hover:bg-zinc-700/70",
                  isMuted && "bg-rose-500/20"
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
                  "p-2 rounded-md hover:bg-zinc-700/70",
                  isCameraOn && "bg-emerald-500/20"
                )}
              >
                {isCameraOn ? (
                  <VideoOff className="h-5 w-5 text-emerald-500" />
                ) : (
                  <Video className="h-5 w-5" />
                )}
              </button>
            </ActionTooltip>

            {/* Gamepad */}
            <ActionTooltip label="Start activity / Game" side="top">
              <button className="p-2 rounded-md hover:bg-zinc-700/70">
                <Gamepad2 className="h-5 w-5" />
              </button>
            </ActionTooltip>

            {/* Screen share */}
            <ActionTooltip
              label={isScreenSharing ? "Stop sharing" : "Share screen"}
              side="top"
            >
              <button
                onClick={
                  isScreenSharing ? stopScreenSharing : startScreenSharing
                }
                className={cn(
                  "p-2 rounded-md hover:bg-zinc-700/70",
                  isScreenSharing && "bg-emerald-500/20"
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
                  "p-2 rounded-md hover:bg-zinc-700/70",
                  isDeafened && "bg-rose-500/20"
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
        <div className="flex items-center justify-between">
          {/* Avatar + name */}
          <div className="flex items-center gap-x-2">
            <UserButton
              appearance={{
                elements: { avatarBox: "h-8 w-8" },
              }}
              userProfileUrl="/user-profile"
              userProfileMode="navigation"
            />
            <div className="flex flex-col">
              <span className="font-semibold text-sm leading-tight">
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
                  "p-2 rounded-md hover:bg-zinc-700/50",
                  isMuted && "bg-rose-500/20"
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
                  "p-2 rounded-md hover:bg-zinc-700/50",
                  isDeafened && "bg-rose-500/20"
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
