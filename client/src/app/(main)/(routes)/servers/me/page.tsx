"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useModalStore } from "@/hooks/use-modal-store";
import { Skeleton } from "@/components/ui/skeleton";
import { Server } from "@/types";
import { useApiClient } from "@/hooks/use-api-client";
import { QUERY_KEYS } from "@/lib/constants";

const MePage = () => {
  const { onOpen } = useModalStore();
  const { user, isLoaded } = useUser();
  const apiClient = useApiClient();

  const fetchMyServers = async (): Promise<Server[]> => {
    const { data } = await apiClient.get<Server[]>("/api/servers");
    return data;
  };

  const { data: servers, isLoading: isLoadingServers } = useQuery({
    queryKey: QUERY_KEYS.servers,
    queryFn: fetchMyServers,
    enabled: isLoaded,
  });

  const isLoading = !isLoaded || isLoadingServers;

  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4 p-4">
        <Skeleton className="h-12 w-2/3 md:w-1/3" />
        <Skeleton className="h-6 w-5/6 md:w-1/2" />
        <Skeleton className="h-10 w-48" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center bg-[#F2F3F5] dark:bg-[#313338] p-4 text-center">
      <div className="space-y-4 max-w-md">
        <h1 className="text-4xl font-bold text-zinc-800 dark:text-zinc-200">
          Welcome back, {user?.firstName || "friend"}!
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400">
          This is your personal space. You can find your direct messages and
          friends here. Feel free to explore or start a new community.
        </p>

        {servers && servers.length === 0 && (
          <div className="pt-4 animate-fade-in">
            <p className="mb-2 text-sm text-zinc-500">
              It looks like you are not in any servers yet.
            </p>
            <Button
              onClick={() => onOpen("createServer")}
              className="bg-[#5865F2] hover:bg-[#4752C4] text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Server
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MePage;
