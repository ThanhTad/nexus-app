"use client";

import { useState } from "react";
import qs from "query-string";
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
import { useApiClient } from "@/hooks/use-api-client";
import { toast } from "sonner";

export const DeleteMessageModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();
  const [isLoading, setIsLoading] = useState(false);
  const apiClient = useApiClient();

  const isModalOpen = isOpen && type === "deleteMessage";
  const { apiUrl, query } = data;

  const onConfirm = async () => {
    try {
      setIsLoading(true);
      const url = qs.stringifyUrl({ url: apiUrl!, query });
      await apiClient.delete(url);
      toast.success("Message deleted successfully.");
      onClose();
    } catch (error) {
      console.log(error);
      toast.error("Failed to delete message. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl">Delete Message</DialogTitle>
          <DialogDescription>
            Are you sure you want to do this? <br />
            The message will be permanently deleted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button disabled={isLoading} onClick={onClose} variant="ghost">
            Cancel
          </Button>
          <Button disabled={isLoading} onClick={onConfirm} variant="destructive">
            Confirm
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
