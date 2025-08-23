import { redirect } from "next/navigation";
import { ChannelType, Channel, MemberWithProfile, FullServer } from "@/types";

import { currentProfile } from "@/lib/current-profile";

import { ServerHeader } from "./server-header";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { ServerChannel } from "./server-channel";
import { ServerSection } from "./server-section";
import { ServerMember } from "./server-member";
// import { ServerSearch } from "./server-search";

interface ServerSidebarProps {
  server: FullServer;
}

export const ServerSidebar = async ({ server }: ServerSidebarProps) => {
  const profile = await currentProfile();
  if (!profile) return redirect("/");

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

  // Lấy danh sách thành viên (loại bỏ chính mình ra khỏi danh sách)
  const members = server.members.filter(
    (member: MemberWithProfile) => member.profileId !== profile.id
  );

  // Xác định vai trò của người dùng hiện tại trong server
  const role = server.members.find(
    (member: MemberWithProfile) => member.profileId === profile.id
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

        {/* Hiển thị danh sách thành viên */}
        {!!members.length && (
          <div className="mb-2">
            <ServerSection
              sectionType="members"
              role={role}
              label="Members"
              server={server}
            />
            <div className="space-y-[2px]">
              {members.map((member: MemberWithProfile) => (
                <ServerMember key={member.id} member={member} />
              ))}
            </div>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};
