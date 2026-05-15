import { ConversationSidebar } from "@/components/conversation/conversation-sidebar";
import { ConversationMobileToggle } from "@/components/conversation/conversation-mobile-toggle";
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
    <main className="flex h-full min-w-0 overflow-hidden">
      <ConversationMobileToggle
        conversations={conversations}
        currentProfile={profile}
      />
      <div className="z-20 hidden h-full w-60 flex-col md:flex">
        <ConversationSidebar
          conversations={conversations}
          currentProfile={profile}
        />
      </div>
      <div className="h-full min-w-0 flex-1">{children}</div>
    </main>
  );
};

export default MeLayout;
