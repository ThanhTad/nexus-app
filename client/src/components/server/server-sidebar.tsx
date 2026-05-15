"use client";

import {
  ChannelType,
  Channel,
  MemberWithProfile,
  FullServer,
  Profile,
} from "@/types";
import { ServerHeader } from "./server-header";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ServerChannel } from "./server-channel";
import { ServerSection } from "./server-section";
import { useCurrentMember } from "../providers/member-provider";
import { ServerSidebarSkeleton } from "./server-sidebar-skeleton";
import { ServerProfileSection } from "./server-sidebar-client";
import { useEffect } from "react";
import { useSocket } from "../providers/socket-provider";
import { SOCKET_EVENTS } from "@/lib/constants";
// import { ServerSearch } from "./server-search";

interface ServerSidebarProps {
  server: FullServer;
  profile: Profile;
}

export const ServerSidebar = ({ server, profile }: ServerSidebarProps) => {
  const { member: currentMember } = useCurrentMember();
  const { socket, isConnected } = useSocket();

  useEffect(() => {
    if (socket && isConnected) {
      socket.emit(SOCKET_EVENTS.getServerVoiceStates, { serverId: server.id });
    }
  }, [socket, isConnected, server.id]);

  if (!currentMember) {
    return <ServerSidebarSkeleton />;
  }

  const textChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.TEXT
  );
  const audioChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.AUDIO
  );
  const videoChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.VIDEO
  );

  const currentMemberWithProfile = server.members.find(
    (member: MemberWithProfile) => member.profileId === currentMember.profileId
  );
  const role = currentMemberWithProfile?.role;

  return (
    <div className="flex h-full w-full flex-col bg-[#f2f3f5] text-zinc-900 shadow-[inset_-1px_0_0_rgb(0_0_0/0.06)] dark:bg-[var(--nexus-sidebar)] dark:text-zinc-100 dark:shadow-[inset_-1px_0_0_var(--nexus-border)]">
      <ServerHeader
        server={server}
        currentMember={currentMemberWithProfile}
        role={role}
      />
      <ScrollArea className="flex-1 px-2.5">
        {/* TODO: ServerSearch component */}
        <Separator className="my-2 rounded-md bg-zinc-300/70 dark:bg-white/10" />

        {/* Hiển thị Kênh Text */}
        {!!textChannels.length && (
          <div className="mb-3">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.TEXT}
              role={role}
              label="Text Channels"
              server={server}
              currentMember={currentMemberWithProfile}
            />
            <div className="space-y-0.5">
              {textChannels.map((channel: Channel) => (
                <ServerChannel
                  key={channel.id}
                  channel={channel}
                  role={role}
                  server={server}
                />
              ))}
            </div>
          </div>
        )}

        {/* Hiển thị Kênh Audio */}
        {!!audioChannels.length && (
          <div className="mb-3">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.AUDIO}
              role={role}
              label="Voice Channels"
              server={server}
              currentMember={currentMemberWithProfile}
            />
            <div className="space-y-0.5">
              {audioChannels.map((channel: Channel) => (
                <ServerChannel
                  key={channel.id}
                  channel={channel}
                  role={role}
                  server={server}
                />
              ))}
            </div>
          </div>
        )}

        {/* Hiển thị Kênh Video */}
        {!!videoChannels.length && (
          <div className="mb-3">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.VIDEO}
              role={role}
              label="Video Channels"
              server={server}
              currentMember={currentMemberWithProfile}
            />
            <div className="space-y-0.5">
              {videoChannels.map((channel: Channel) => (
                <ServerChannel
                  key={channel.id}
                  channel={channel}
                  role={role}
                  server={server}
                />
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
      <div className="mt-auto border-t border-zinc-300/70 p-2 dark:border-white/10">
        <ServerProfileSection profile={profile} />
      </div>
    </div>
  );
};
