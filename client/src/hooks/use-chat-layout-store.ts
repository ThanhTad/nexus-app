import { create } from "zustand";

interface ChatLayoutStore {
  isMemberSidebarOpen: boolean;
  toggleMemberSidebar: () => void;
}

export const useChatLayoutStore = create<ChatLayoutStore>((set) => ({
  isMemberSidebarOpen: true, // Mặc định mở
  toggleMemberSidebar: () =>
    set((state) => ({ isMemberSidebarOpen: !state.isMemberSidebarOpen })),
}));
