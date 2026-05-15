// =======================================================================
// CLIENT-SIDE API CALLS
// =======================================================================

import { Channel, ChannelType } from "@/types";
import { AxiosInstance } from "axios";

/**
 * [CLIENT] Tạo một kênh mới.
 */
export const createChannel = async (
  apiClient: AxiosInstance,
  serverId: string,
  data: { name: string; type: ChannelType },
): Promise<Channel> => {
  const response = await apiClient.post<Channel>(
    `/api/servers/${serverId}/channels`,
    data,
  );
  return response.data;
};

/**
 * [CLIENT] Cập nhật kênh.
 */
export const updateChannel = async (
  apiClient: AxiosInstance,
  serverId: string,
  channelId: string,
  data: { name: string; type: ChannelType },
): Promise<Channel> => {
  const response = await apiClient.patch<Channel>(
    `/api/servers/${serverId}/channels/${channelId}`,
    data,
  );
  return response.data;
};

/**
 * [CLIENT] Xóa kênh.
 */
export const deleteChannel = async (
  apiClient: AxiosInstance,
  serverId: string,
  channelId: string,
): Promise<Channel> => {
  const response = await apiClient.delete<Channel>(
    `/api/servers/${serverId}/channels/${channelId}`,
  );
  return response.data;
};
