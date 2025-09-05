// client/src/app/(main)/(routes)/servers/[serverId]/page.tsx

import { getMyProfileSC } from "@/lib/api/server/profiles";
import { getServerDetailsSC } from "@/lib/api/server/servers";
import { RedirectToSignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";

interface ServerIdPageProps {
  params: {
    serverId: string;
  };
}

const ServerIdPage = async ({ params }: ServerIdPageProps) => {
  const resolvedParams = await params;
  // 1. Lấy profile của người dùng hiện tại
  const profile = await getMyProfileSC();

  if (!profile) {
    return <RedirectToSignIn />;
  }

  // 2. Tìm server và đảm bảo người dùng là thành viên
  // Sau đó, tìm kênh đầu tiên trong server đó có tên là "general"
  const server = await getServerDetailsSC(resolvedParams.serverId);

  // Lấy kênh "general" đầu tiên từ kết quả
  const initialChannel = server?.channels?.find(
    (channel) => channel.name === "general"
  );
  // 3. Nếu không có kênh "general", có thể có lỗi logic hoặc server mới tạo
  // Trong trường hợp này, chỉ cần trả về null hoặc một trang lỗi đơn giản
  // (Layout vẫn sẽ hiển thị sidebar để người dùng có thể điều hướng)
  if (!initialChannel) {
    return null;
  }

  // 4. Nếu tìm thấy kênh "general", chuyển hướng người dùng đến trang của kênh đó
  return redirect(
    `/servers/${resolvedParams.serverId}/channels/${initialChannel.id}`
  );
};

export default ServerIdPage;
