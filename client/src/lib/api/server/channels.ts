// =======================================================================
// SERVER-SIDE API CALLS
// =======================================================================

import { serverApi } from "@/lib/axios";
import { Channel } from "@/types";
import { auth } from "@clerk/nextjs/server";
import axios from "axios";
import { cache } from "react";

/**
 * [SERVER] Lấy danh sách kênh của một server.
 */
export const getChannelsForServerSC = async (
  serverId: string
): Promise<Channel[]> => {
  const { getToken } = await auth();
  const token = await getToken();

  const response = await serverApi.get<Channel[]>(
    `/api/servers/${serverId}/channels`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  return response.data;
};

/**
 * [SERVER] Lấy thông tin một kênh cụ thể.
 */
export const getChannelByIdSC = cache(
  async (serverId: string, channelId: string): Promise<Channel | null> => {
    const { getToken } = await auth();
    const token = await getToken();

    try {
      const response = await serverApi.get<Channel>(
        `/api/servers/${serverId}/channels/${channelId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }
);
