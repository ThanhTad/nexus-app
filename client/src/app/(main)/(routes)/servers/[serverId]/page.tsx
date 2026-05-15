// client/src/app/(main)/(routes)/servers/[serverId]/page.tsx
import { ServerWelcome } from "@/components/server/server-welcome";
import { getServerDetailsSC } from "@/lib/api/server/servers";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

interface ServerIdPageProps {
  params: Promise<{
    serverId: string;
  }>;
}

const ServerIdPage = async ({ params }: ServerIdPageProps) => {
  const resolvedParams = await params;
  const { userId } = await auth();

  if (!userId) {
    return redirect("/sign-in");
  }

  const server = await getServerDetailsSC(resolvedParams.serverId);

  if (!server) {
    return null;
  }

  const initialChannel = server?.channels?.find(
    (channel) => channel.name === "general"
  );

  if (!initialChannel) {
    return <ServerWelcome serverName={server.name} server={server} />;
  }

  return redirect(
    `/servers/${resolvedParams.serverId}/channels/${initialChannel.id}`
  );
};

export default ServerIdPage;
