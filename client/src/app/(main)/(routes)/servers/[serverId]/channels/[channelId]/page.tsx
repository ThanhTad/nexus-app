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
import MediaGrid from "@/components/MediaGrid";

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

  let channel, member, server;

  try {
    [channel, member, server] = await Promise.all([
      getChannelByIdSC(resolvedParams.serverId, resolvedParams.channelId),
      getMyMemberInfoSC(resolvedParams.serverId),
      getServerDetailsSC(resolvedParams.serverId),
    ]);
  } catch (error) {
    console.error("[CHANNEL_ID_PAGE_API_ERROR]", error);
    return redirect("/servers/me"); // Redirect nếu có lỗi API
  }

  if (!channel || !member || !server) return redirect("/servers/me");

  return (
    <div className="bg-white dark:bg-[#313338] flex h-full">
      {/* Voice Grid (trái) */}
      {channel.type === ChannelType.AUDIO && (
        <div className="flex-1 overflow-hidden">
          <MediaGrid />
        </div>
      )}

      {/* Chat UI (phải) */}
      <div className="w-[350px] flex flex-col border-l border-zinc-700">
        <ChatHeader
          name={channel.name}
          server={server}
          type="channel"
          profile={member?.profile}
        />
        <div className="flex-1 overflow-y-auto">
          <ChatMessages chatId={channel.id} channelName={channel.name} />
        </div>
        <TypingIndicator channelId={channel.id} />
        <ChatInput
          name={channel.name}
          type="channel"
          query={{
            channelId: channel.id,
            serverId: channel.serverId,
          }}
        />
      </div>
    </div>
  );
};

export default ChannelIdPage;
