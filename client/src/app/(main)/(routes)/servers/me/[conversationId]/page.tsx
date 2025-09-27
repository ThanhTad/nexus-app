import { redirect } from "next/navigation";

// Import các hàm API server-side
import { getConversationByIdSC } from "@/lib/api/server/conversations";
import { getMyProfileSC } from "@/lib/api/server/profiles";

// Import các component UI
import { ChatInput } from "@/components/chat/chat-input";
import { ChatMessages } from "@/components/chat/chat-messages";
import { ChatHeader } from "@/components/chat/chat-header";
import { RedirectToSignIn } from "@clerk/nextjs";

interface ConversationIdPageProps {
  params: {
    conversationId: string;
  };
}

const ConversationIdPage = async ({ params }: ConversationIdPageProps) => {
  const profile = await getMyProfileSC();
  if (!profile) return <RedirectToSignIn />;

  const conversation = await getConversationByIdSC(params.conversationId);
  if (!conversation) return redirect("/servers/me");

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
