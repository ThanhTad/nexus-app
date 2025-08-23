// client/src/lib/api/channels.ts
import apiClient from "./api-client";
import { Channel, ChannelType } from "@/types";

// GET /api/servers/:serverId/channels
// Lấy danh sách kênh của một server
export const getChannelsForServer = async (
  serverId: string
): Promise<Channel[]> => {
  const response = await apiClient.get<Channel[]>(
    `/servers/${serverId}/channels`
  );
  return response.data;
};

// POST /api/servers/:serverId/channels
// Tạo một kênh mới
export const createChannel = async (
  serverId: string,
  data: { name: string; type: ChannelType }
): Promise<Channel> => {
  const response = await apiClient.post<Channel>(
    `/servers/${serverId}/channels`,
    data
  );
  return response.data;
};
