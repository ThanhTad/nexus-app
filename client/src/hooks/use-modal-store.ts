// client/src/hooks/use-modal-store.ts
import { ModalData, ModalType } from "@/types";
import { create } from "zustand";

export interface ModalQuery {
  serverId?: string;
  channelId?: string;
  messageId?: string;
  conversationId?: string;
  [key: string]: string | number | boolean | null | undefined;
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
