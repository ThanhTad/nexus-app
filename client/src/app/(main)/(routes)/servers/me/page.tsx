"use client";

import { useQuery } from "@tanstack/react-query";
import { useUser } from "@clerk/nextjs";
import { MessageCircle, Plus, ServerIcon, Sparkles } from "lucide-react";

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
      <div className="flex h-full flex-col items-center justify-center space-y-4 bg-white p-4 dark:bg-[var(--nexus-main)]">
        <Skeleton className="h-12 w-2/3 md:w-1/3" />
        <Skeleton className="h-6 w-5/6 md:w-1/2" />
        <Skeleton className="h-10 w-48" />
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-white p-5 pt-16 text-zinc-900 dark:bg-[var(--nexus-main)] dark:text-zinc-100 md:pt-5">
      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-500">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight md:text-4xl">
              Welcome back, {user?.firstName || "friend"}.
            </h1>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Jump into direct messages or continue building your communities.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-200 bg-zinc-100/70 p-5 dark:border-white/10 dark:bg-[#232428]">
            <MessageCircle className="mb-4 h-6 w-6 text-indigo-500" />
            <h2 className="font-semibold">Direct messages</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
              Your conversations live in the sidebar. Start a chat from any member list or create a new DM.
            </p>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-zinc-100/70 p-5 dark:border-white/10 dark:bg-[#232428]">
            <ServerIcon className="mb-4 h-6 w-6 text-emerald-500" />
            <h2 className="font-semibold">Servers</h2>
            <p className="mt-1 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
              {servers?.length
                ? `You are in ${servers.length} server${servers.length === 1 ? "" : "s"}. Pick one from the rail to continue.`
                : "Create your first server to start organizing channels, voice and members."}
            </p>
          </div>
        </div>

        {servers && servers.length === 0 && (
          <div className="mt-6 animate-fade-in rounded-2xl border border-dashed border-indigo-500/30 bg-indigo-500/5 p-5">
            <p className="mb-3 text-sm text-zinc-500 dark:text-zinc-400">
              It looks like you are not in any servers yet.
            </p>
            <Button
              onClick={() => onOpen("createServer")}
              className="bg-indigo-600 text-white hover:bg-indigo-500"
            >
              <Plus className="mr-2 h-4 w-4" />
              Create Your First Server
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MePage;
