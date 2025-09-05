// client/src/app/(main)/(routes)/servers/[serverId]/layout.tsx

import { ChannelLayout } from "@/components/layout/channel-layout";
import { MemberSidebar } from "@/components/member/member-sidebar";
import { MemberProvider } from "@/components/providers/member-provider";
import { ServerSidebar } from "@/components/server/server-sidebar";
import { getMyMemberInfoSC } from "@/lib/api/server/members";
import { getServerDetailsSC } from "@/lib/api/server/servers";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

const ServerLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { serverId: string };
}) => {
  const resolvedParams = await params;
  // 1. Kiểm tra đăng nhập trước tiên
  const { userId } = await auth();
  if (!userId) {
    // Middleware của Clerk sẽ xử lý, nhưng đây là một lớp bảo vệ an toàn
    return redirect("/sign-in");
  }

  // 2. Fetch đồng thời cả server details và thông tin member (bao gồm cả profile)
  // Chỉ cần 2 API call thay vì 3.
  const [server, member] = await Promise.all([
    getServerDetailsSC(resolvedParams.serverId),
    getMyMemberInfoSC(resolvedParams.serverId),
  ]);

  // 3. Kiểm tra kết quả
  // Nếu không có server, hoặc user không phải là thành viên -> redirect
  if (!server || !member) {
    return redirect("/"); // Redirect về trang chủ an toàn hơn
  }

  // 4. Lấy profile từ object member đã có. KHÔNG cần gọi API riêng.
  const profile = member.profile;

  // 5. Kiểm tra nếu profile bị thiếu (lỗi dữ liệu không nhất quán)
  if (!profile) {
    console.error("Profile not found for a valid member. Data inconsistency!");
    return redirect("/");
  }

  // 6. Render layout, bọc mọi thứ trong Provider
  return (
    <MemberProvider member={member}>
      <ChannelLayout
        left={<ServerSidebar server={server} profile={profile} />}
        main={children}
        right={<MemberSidebar serverId={resolvedParams.serverId} />}
      />
    </MemberProvider>
  );
};

export default ServerLayout;
