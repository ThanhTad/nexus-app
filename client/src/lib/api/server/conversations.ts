import { serverApi } from "@/lib/axios";
import { ConversationWithProfiles } from "@/types";
import { auth } from "@clerk/nextjs/server";
import axios from "axios";

export const getAllConversationsSC = async (): Promise<
  ConversationWithProfiles[]
> => {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    return []; // Trả về mảng rỗng nếu không có token
  }

  try {
    const response = await serverApi.get<ConversationWithProfiles[]>(
      "api/conversations",
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error) {
    console.error("Failed to fetch conversations:", error);
    return []; // Trả về mảng rỗng nếu có lỗi
  }
};

export const getConversationByIdSC = async (
  conversationId: string
): Promise<ConversationWithProfiles | null> => {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    return null;
  }

  try {
    const response = await serverApi.get<ConversationWithProfiles>(
      `api/conversations/${conversationId}`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null; // Trả về null nếu không tìm thấy hoặc không có quyền
    }
    console.error("Failed to fetch conversation details:", error);
    return null;
  }
};
