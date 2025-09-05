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
// import { ServerSearch } from "./server-search";

interface ServerSidebarProps {
  server: FullServer;
  profile: Profile;
}

export const ServerSidebar = ({ server, profile }: ServerSidebarProps) => {
  const { member: currentMember } = useCurrentMember();

  // Nếu không có member, có thể hiển thị trạng thái loading hoặc null
  if (!currentMember) {
    return <ServerSidebarSkeleton />;
  }

  // Phân loại kênh
  const textChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.TEXT
  );
  const audioChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.AUDIO
  );
  const videoChannels = server.channels.filter(
    (channel: Channel) => channel.type === ChannelType.VIDEO
  );

  // Xác định vai trò của người dùng hiện tại trong server
  const role = server.members.find(
    (member: MemberWithProfile) => member.profileId === currentMember.profileId
  )?.role;

  return (
    <div className="flex flex-col h-full text-primary w-full dark:bg-[#2B2D31] bg-[#F2F3F5]">
      <ServerHeader server={server} role={role} />
      <ScrollArea className="flex-1 px-3">
        {/* TODO: ServerSearch component */}
        <Separator className="bg-zinc-200 dark:bg-zinc-700 rounded-md my-2" />

        {/* Hiển thị Kênh Text */}
        {!!textChannels.length && (
          <div className="mb-2">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.TEXT}
              role={role}
              label="Text Channels"
            />
            <div className="space-y-[2px]">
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
          <div className="mb-2">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.AUDIO}
              role={role}
              label="Voice Channels"
            />
            <div className="space-y-[2px]">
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
          <div className="mb-2">
            <ServerSection
              sectionType="channels"
              channelType={ChannelType.VIDEO}
              role={role}
              label="Video Channels"
            />
            <div className="space-y-[2px]">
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
      <div className="mt-auto p-2">
        <ServerProfileSection profile={profile} />
      </div>
    </div>
  );
};
