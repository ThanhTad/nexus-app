"use client";

import { useQuery } from "@tanstack/react-query";

import { NavigationItem } from "./navigation-item";
import { ServerSkeleton } from "../loaders/server-skeleton";
import { useAuth } from "@clerk/nextjs";
import { getMyServers } from "@/lib/api/client/servers";
import { useApiClient } from "@/hooks/use-api-client";
import { QUERY_KEYS } from "@/lib/constants";

export const NavigationServerList = () => {
  const { isSignedIn } = useAuth();
  const apiClient = useApiClient();

  const {
    data: servers,
    isLoading,
    isError,
  } = useQuery({
    queryKey: QUERY_KEYS.servers,
    queryFn: () => getMyServers(apiClient),
    enabled: isSignedIn,
  });

  if (isLoading) {
    return <ServerSkeleton />;
  }

  if (isError) {
    return (
      <div className="p-3 text-center text-xs text-zinc-500">
        Could not load servers.
      </div>
    );
  }

  return (
    <>
      {servers?.map((server) => (
        <div key={server.id} className="mb-4">
          <NavigationItem
            id={server.id}
            name={server.name}
            imageUrl={server.imageUrl}
          />
        </div>
      ))}
    </>
  );
};
