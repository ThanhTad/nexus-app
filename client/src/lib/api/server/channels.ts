import { Channel } from "@/types";
import { cache } from "react";
import { serverFetch } from "./fetcher";

/**
 * [SERVER] Lấy danh sách kênh của một server.
 */
export const getChannelsForServerSC = async (
  serverId: string,
): Promise<Channel[]> => {
  const data = await serverFetch<Channel[]>(
    `/api/servers/${serverId}/channels`,
    {
      next: { tags: [`channels-${serverId}`] },
    },
  );
  return data || [];
};

/**
 * [SERVER] Lấy thông tin một kênh cụ thể.
 */
export const getChannelByIdSC = cache(
  async (serverId: string, channelId: string): Promise<Channel | null> => {
    return serverFetch<Channel>(
      `/api/servers/${serverId}/channels/${channelId}`,
      {
        next: { tags: [`channel-${channelId}`] },
      },
    );
  },
);
