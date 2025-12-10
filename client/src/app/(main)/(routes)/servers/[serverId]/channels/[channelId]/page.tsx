import { RedirectToSignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";

import { ChatInput } from "@/components/chat/chat-input";
import { ChatMessages } from "@/components/chat/chat-messages";
import { auth } from "@clerk/nextjs/server";
import { getChannelByIdSC } from "@/lib/api/server/channels";
import { getServerDetailsSC } from "@/lib/api/server/servers";
import { ChatHeader } from "@/components/chat/chat-header";
import { TypingIndicator } from "@/components/chat/typing-indicator";
import { getMyMemberInfoSC } from "@/lib/api/server/members";
import { ChannelType } from "@/types";
import MediaGrid from "@/components/webrtc/MediaGrid";
import { VoiceChannelLayout } from "@/components/layout/voice-channel-layout";

interface ChannelIdPageProps {
  params: {
    serverId: string;
    channelId: string;
  };
}

const ChannelIdPage = async ({ params }: ChannelIdPageProps) => {
  const resolvedParams = await params;

  const { userId } = await auth();
  if (!userId) return <RedirectToSignIn />;

  const [channel, member, server] = await Promise.all([
    getChannelByIdSC(resolvedParams.serverId, resolvedParams.channelId),
    getMyMemberInfoSC(resolvedParams.serverId),
    getServerDetailsSC(resolvedParams.serverId),
  ]);

  if (!channel || !member || !server) return redirect("/servers/me");

  if (channel.type === ChannelType.TEXT) {
    return (
      <div className="bg-white dark:bg-[#313338] flex flex-col h-full">
        <ChatHeader
          name={channel.name}
          server={server}
          type="channel"
          profile={member?.profile}
          channelType={channel.type}
        />
        <div className="flex-1 overflow-y-auto">
          <ChatMessages
            chatId={channel.id}
            channelName={channel.name}
            type="channel"
          />
        </div>
        <TypingIndicator channelId={channel.id} />
        <ChatInput
          name={channel.name}
          type="channel"
          server={server}
          channel={channel}
          query={{
            channelId: channel.id,
            serverId: channel.serverId,
          }}
        />
      </div>
    );
  }

  if (
    channel.type === ChannelType.AUDIO ||
    channel.type === ChannelType.VIDEO
  ) {
    return (
      <VoiceChannelLayout
        mainContent={<MediaGrid />}
        chatSidebar={
          <>
            <ChatHeader
              name={channel.name}
              server={server}
              type="channel"
              profile={member?.profile}
              channelType={channel.type}
            />
            <div className="flex-1 overflow-y-auto">
              <ChatMessages
                chatId={channel.id}
                channelName={channel.name}
                type="channel"
              />
            </div>
            <TypingIndicator channelId={channel.id} />
            <ChatInput
              name={channel.name}
              type="channel"
              server={server}
              channel={channel}
              query={{
                channelId: channel.id,
                serverId: channel.serverId,
              }}
            />
          </>
        }
      />
    );
  }

  return null;
};

export default ChannelIdPage;
