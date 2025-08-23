// client/src/hooks/use-modal-store.ts
import { ChannelType, Server } from "@/types";
import { create } from "zustand";

export type ModalType =
  | "createServer"
  | "invite"
  | "editServer"
  | "members"
  | "createChannel";

interface ModalData {
  server?: Server;
  channelType?: ChannelType;
  // Các dữ liệu khác cho các modal tương lai có thể thêm vào đây
  // channel?: Channel;
  // apiUrl?: string;
  // query?: Record<string, any>;
}

interface ModalStore {
  type: ModalType | null;
  data: ModalData;
  isOpen: boolean;
  onOpen: (type: ModalType, data?: ModalData) => void;
  onClose: () => void;
}

export const useModalStore = create<ModalStore>((set) => ({
  type: null,
  data: {},
  isOpen: false,
  onOpen: (type, data = {}) => set({ isOpen: true, type, data }),
  onClose: () => set({ type: null, isOpen: false, data: {} }),
}));
