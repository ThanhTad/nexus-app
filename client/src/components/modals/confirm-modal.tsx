"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useModalStore } from "@/hooks/use-modal-store";
import { Button } from "@/components/ui/button";

export const ConfirmModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();
  const [isLoading, setIsLoading] = useState(false);

  const isModalOpen = isOpen && type === "deleteAccount";
  const { onConfirm } = data;

  const handleConfirm = async () => {
    if (typeof onConfirm !== "function") {
      console.warn("onConfirm is not a function. Closing modal.");
      onClose();
      return;
    }

    try {
      setIsLoading(true);
      await onConfirm();
      onClose();
    } catch (error) {
      console.error("Confirmation action failed", error);
    } finally {
      setIsLoading(false);
    }
  };

  const modalContent = {
    deleteAccount: {
      title: "Bạn có chắc chắn không?",
      description:
        "Hành động này không thể hoàn tác. Tài khoản của bạn sẽ bị xóa vĩnh viễn.",
      confirmText: "Xóa tài khoản",
    },
  };

  const content = isModalOpen ? modalContent[type] : null;

  if (!content) return null;

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl">{content.title}</DialogTitle>
          <DialogDescription>{content.description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button disabled={isLoading} onClick={onClose} variant="ghost">
            Hủy
          </Button>
          <Button
            disabled={isLoading}
            onClick={handleConfirm}
            variant="destructive"
          >
            {isLoading ? "Đang xử lý..." : content.confirmText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
