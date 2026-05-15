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
import { deleteServer } from "@/lib/api/client/servers";
import { toast } from "sonner";

export const DeleteServerModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();
  const router = useRouter();
  const apiClient = useApiClient();
  const [isLoading, setIsLoading] = useState(false);

  const isModalOpen = isOpen && type === "deleteServer";
  const { server } = data;

  const onConfirm = async () => {
    try {
      setIsLoading(true);
      if (!server) return;
      await deleteServer(apiClient, server.id);
      toast.success("Server deleted.");
      onClose();
      router.push("/");
      router.refresh();
    } catch (error) {
      void error;
      toast.error("Failed to delete server.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="border-zinc-200 bg-white text-zinc-900 dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader>
          <DialogTitle className="text-xl">Delete Server</DialogTitle>
          <DialogDescription>
            Are you sure you want to do this? <br />
            <span className="font-semibold text-indigo-500">
              {server?.name}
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
