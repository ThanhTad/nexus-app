// src/lib/api/client/conversations.ts
import { ConversationWithProfiles } from "@/types";
import { AxiosInstance } from "axios";

/**
 * [CLIENT] Tạo cuộc trò chuyện mới (Direct Message) với một user khác thông qua email
 */
export const createConversation = async (
  apiClient: AxiosInstance,
  email: string,
): Promise<ConversationWithProfiles> => {
  const response = await apiClient.post<ConversationWithProfiles>(
    "/api/conversations",
    {
      email,
    },
  );
  return response.data;
};
