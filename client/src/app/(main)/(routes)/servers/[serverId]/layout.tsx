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
  params: Promise<{ serverId: string }>;
}) => {
  const resolvedParams = await params;
  const { userId } = await auth();
  if (!userId) {
    return redirect("/sign-in");
  }

  const [server, member] = await Promise.all([
    getServerDetailsSC(resolvedParams.serverId),
    getMyMemberInfoSC(resolvedParams.serverId),
  ]);

  if (!server || !member) {
    return redirect("/");
  }

  const profile = member.profile;

  if (!profile) {
    console.error("Profile not found for a valid member. Data inconsistency!");
    return redirect("/");
  }

  return (
    <MemberProvider member={member}>
      <ChannelLayout
        left={<ServerSidebar server={server} profile={profile} />}
        main={children}
        right={<MemberSidebar server={server} />}
      />
    </MemberProvider>
  );
};

export default ServerLayout;
