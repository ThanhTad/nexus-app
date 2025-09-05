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
  data: { name: string; type: ChannelType }
): Promise<Channel> => {
  const response = await apiClient.post<Channel>(
    `/api/servers/${serverId}/channels`,
    data
  );
  return response.data;
};
