import { ConversationWithProfiles } from "@/types";
import { serverFetch } from "./fetcher";
import { cache } from "react";

export const getAllConversationsSC = async (): Promise<
  ConversationWithProfiles[]
> => {
  const data = await serverFetch<ConversationWithProfiles[]>(
    "/api/conversations",
    {
      next: { tags: ["my-conversations"] },
    },
  );
  return data || [];
};

export const getConversationByIdSC = cache(
  async (conversationId: string): Promise<ConversationWithProfiles | null> => {
    return serverFetch<ConversationWithProfiles>(
      `/api/conversations/${conversationId}`,
      {
        next: { tags: [`conversation-${conversationId}`] },
      },
    );
  },
);
