import { ConversationSidebar } from "@/components/conversation/conversation-sidebar";
import { getAllConversationsSC } from "@/lib/api/server/conversations";
import { getMyProfileSC } from "@/lib/api/server/profiles";
import { RedirectToSignIn } from "@clerk/nextjs";

const MeLayout = async ({ children }: { children: React.ReactNode }) => {
  const profile = await getMyProfileSC();
  if (!profile) {
    return <RedirectToSignIn />;
  }

  const conversations = await getAllConversationsSC();
  if (!conversations) {
    return <div>Failed to load conversations.</div>;
  }

  return (
    <main className="h-full flex">
      <div className="hidden md:flex h-full w-60 z-20 flex-col">
        <ConversationSidebar
          conversations={conversations}
          currentProfile={profile}
        />
      </div>
      <div className="flex-1 h-full">{children}</div>
    </main>
  );
};

export default MeLayout;
