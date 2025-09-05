import { PaginatedMessagesResponse } from "@/types";
import { AxiosInstance } from "axios";

/**
 * [CLIENT] Lấy một batch tin nhắn cho một kênh, có hỗ trợ phân trang cursor.
 * @param apiClient - Instance của Axios đã được xác thực.
 * @param channelId - ID của kênh.
 * @param cursor - ID của tin nhắn cuối cùng đã tải (để tải trang tiếp theo).
 * @returns {Promise<PaginatedMessagesResponse>} - Một object chứa danh sách tin nhắn và cursor tiếp theo.
 */
export const getMessages = async (
  apiClient: AxiosInstance,
  channelId: string,
  cursor?: string
): Promise<PaginatedMessagesResponse> => {
  // Xây dựng URL với query params
  const url = `/channels/${channelId}/messages`;
  const params = new URLSearchParams();
  if (cursor) {
    params.append("cursor", cursor);
  }

  // Gửi request
  const response = await apiClient.get<PaginatedMessagesResponse>(url, {
    params,
  });
  return response.data;
};
