import { create } from "zustand";

interface ReplyData {
  id: string;
  name: string;
  content: string;
}

interface ChatReplyStore {
  replyingTo: ReplyData | null;
  setReply: (data: ReplyData | null) => void;
}

export const useChatReplyStore = create<ChatReplyStore>((set) => ({
  replyingTo: null,
  setReply: (data) => set({ replyingTo: data }),
}));
