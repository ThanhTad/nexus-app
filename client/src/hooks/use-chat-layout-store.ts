import { create } from "zustand";

interface ChatLayoutStore {
  isMemberSidebarOpen: boolean;
  toggleMemberSidebar: () => void;

  isChatSidebarOpen: boolean;
  toggleChatSidebar: () => void;
  setChatSidebarOpen: (isOpen: boolean) => void;
}

export const useChatLayoutStore = create<ChatLayoutStore>((set) => ({
  isMemberSidebarOpen: true, // Mặc định mở
  toggleMemberSidebar: () =>
    set((state) => ({ isMemberSidebarOpen: !state.isMemberSidebarOpen })),

  isChatSidebarOpen: true, // Mặc định mở
  toggleChatSidebar: () =>
    set((state) => ({ isChatSidebarOpen: !state.isChatSidebarOpen })),
  setChatSidebarOpen: (isChatSidebarOpen) => set({ isChatSidebarOpen }),
}));
