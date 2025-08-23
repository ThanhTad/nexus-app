// client/src/app/(main)/(routes)/servers/[serverId]/layout.tsx

import { ServerSidebar } from "@/components/server/server-sidebar";
import { getServerDetails } from "@/lib/api";
import { currentProfile } from "@/lib/current-profile";
import { RedirectToSignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";

const ServerLayout = async ({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { serverId: string };
}) => {
  const resolvedParams = await params;
  const profile = await currentProfile();

  // Nếu không có profile, render component RedirectToSignIn
  // Nó sẽ xử lý việc chuyển hướng người dùng đến trang đăng nhập
  if (!profile) {
    return <RedirectToSignIn />;
  }

  // Logic kiểm tra xem người dùng có phải là thành viên của server không
  const server = await getServerDetails(resolvedParams.serverId);

  // Nếu không tìm thấy server (hoặc người dùng không phải thành viên),
  // chuyển hướng về trang chủ
  if (!server) {
    return redirect("/");
  }

  // Nếu mọi thứ hợp lệ, render layout bình thường
  return (
    <div className="h-full">
      <div className="hidden md:flex h-full w-60 z-20 flex-col fixed inset-y-0">
        <ServerSidebar server={server} />
      </div>
      <main className="h-full md:pl-60">{children}</main>
    </div>
  );
};

export default ServerLayout;
