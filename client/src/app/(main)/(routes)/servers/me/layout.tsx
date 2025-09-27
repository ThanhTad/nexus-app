import { NavigationSidebar } from "@/components/navigation/navigation-sidebar";
import { ConversationSidebar } from "@/components/conversation/conversation-sidebar";
import { getAllConversationsSC } from "@/lib/api/server/conversations";
import { getMyProfileSC } from "@/lib/api/server/profiles";
import { RedirectToSignIn } from "@clerk/nextjs";

const MeLayout = async ({ children }: { children: React.ReactNode }) => {
  // Fetch danh sách các cuộc trò chuyện ở layout
  const profile = await getMyProfileSC();
  if (!profile) {
    return <RedirectToSignIn />;
  }

  const conversations = await getAllConversationsSC();
  if (!conversations) {
    // Xử lý lỗi nếu API thất bại
  }

  return (
    <div className="h-full">
      {/* Sidebar ngoài cùng */}
      <div className="hidden md:flex h-full w-[72px] z-30 flex-col fixed inset-y-0">
        <NavigationSidebar />
      </div>
      <main className="md:pl-[72px] h-full flex">
        {/* Sidebar thứ hai (danh sách DM) */}
        <div className="hidden md:flex h-full w-60 z-20 flex-col">
          <ConversationSidebar
            conversations={conversations}
            currentProfile={profile}
          />
        </div>
        {/* Nội dung chính (sẽ là MePage hoặc ConversationIdPage) */}
        <div className="flex-1 h-full">{children}</div>
      </main>
    </div>
  );
};

export default MeLayout;
