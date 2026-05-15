import { redirect } from "next/navigation";

import { getConversationByIdSC } from "@/lib/api/server/conversations";
import { getMyProfileSC } from "@/lib/api/server/profiles";

import { ChatInput } from "@/components/chat/chat-input";
import { ChatMessages } from "@/components/chat/chat-messages";
import { ChatHeader } from "@/components/chat/chat-header";
import { RedirectToSignIn } from "@clerk/nextjs";

interface ConversationIdPageProps {
  params: Promise<{
    conversationId: string;
  }>;
}

const ConversationIdPage = async ({ params }: ConversationIdPageProps) => {
  const profile = await getMyProfileSC();
  if (!profile) return <RedirectToSignIn />;

  const resolvedParams = await params;
  const conversation = await getConversationByIdSC(resolvedParams.conversationId);
  if (!conversation) return redirect("/servers/me");

  if (
    conversation.profileOne.id !== profile.id &&
    conversation.profileTwo.id !== profile.id
  ) {
    return redirect("/servers/me");
  }

  // Xác định đối phương trong cuộc trò chuyện
  const otherProfile =
    conversation.profileOne.id === profile.id
      ? conversation.profileTwo
      : conversation.profileOne;

  return (
    <div className="bg-white dark:bg-[#313338] flex flex-col h-full">
      <ChatHeader
        name={otherProfile.name}
        imageUrl={otherProfile.imageUrl}
        type="conversation"
      />
      <ChatMessages
        chatId={conversation.id}
        channelName={otherProfile.name}
        type="conversation"
        currentProfileId={profile.id}
      />
      <ChatInput
        name={otherProfile.name}
        type="conversation"
        query={{ conversationId: conversation.id }}
      />
    </div>
  );
};

export default ConversationIdPage;
