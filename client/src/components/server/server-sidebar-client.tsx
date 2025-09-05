"use client";

import { UserButton, useUser } from "@clerk/nextjs";
import { Mic, Headset } from "lucide-react";

import { Profile } from "@/types";
import { ActionTooltip } from "../action-tooltip";

interface ServerProfileSectionProps {
  profile: Profile;
}

export const ServerProfileSection = ({
  profile,
}: ServerProfileSectionProps) => {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded || !isSignedIn) return null;

  return (
    <div className="p-2 border-t-2 border-neutral-200 dark:border-neutral-800">
      <div className="flex items-center justify-between">
        {/* Phần Avatar và Tên */}
        <div className="flex items-center gap-x-2">
          <UserButton
            appearance={{
              elements: {
                avatarBox: "h-8 w-8",
              },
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

        {/* Phần Các nút chức năng */}
        <div className="flex items-center gap-x-1">
          <ActionTooltip label="Mute" side="top">
            <button className="p-2 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 rounded-md">
              <Mic className="h-4 w-4" />
            </button>
          </ActionTooltip>
          <ActionTooltip label="Deafen" side="top">
            <button className="p-2 hover:bg-zinc-700/10 dark:hover:bg-zinc-700/50 rounded-md">
              <Headset className="h-4 w-4" />
            </button>
          </ActionTooltip>
        </div>
      </div>
    </div>
  );
};
