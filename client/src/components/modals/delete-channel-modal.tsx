"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useModalStore } from "@/hooks/use-modal-store";
import { useApiClient } from "@/hooks/use-api-client";
import { deleteChannel } from "@/lib/api/client/channels";
import { toast } from "sonner";

export const DeleteChannelModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();
  const router = useRouter();
  const apiClient = useApiClient();
  const [isLoading, setIsLoading] = useState(false);

  const isModalOpen = isOpen && type === "deleteChannel";
  const { server, channel } = data;

  const onConfirm = async () => {
    try {
      setIsLoading(true);
      if (!server || !channel) return;
      await deleteChannel(apiClient, server.id, channel.id);
      toast.success("Channel deleted.");
      onClose();
      // Chuyển hướng về server mặc định (ví dụ general channel) sau khi xóa
      router.push(`/servers/${server.id}`);
      router.refresh();
    } catch (error) {
      void error;
      toast.error("Failed to delete channel.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl">Delete Channel</DialogTitle>
          <DialogDescription>
            Are you sure you want to do this? <br />
            <span className="font-semibold text-indigo-500">
              #{channel?.name}
            </span>{" "}
            will be permanently deleted.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button disabled={isLoading} onClick={onClose} variant="ghost">
            Cancel
          </Button>
          <Button
            disabled={isLoading}
            onClick={onConfirm}
            variant="destructive"
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
