"use client";

import { useState } from "react";
import { Check, Copy, RefreshCw } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useModalStore } from "@/hooks/use-modal-store";
import { useOrigin } from "@/hooks/use-origin";
import { useApiClient } from "@/hooks/use-api-client";
import { refreshInviteCode } from "@/lib/api/client/servers";
import { toast } from "sonner";

export const InviteModal = () => {
  const { onOpen, isOpen, onClose, type, data } = useModalStore();
  const origin = useOrigin(); // Hook để lấy origin của website một cách an toàn
  const apiClient = useApiClient();

  const isModalOpen = isOpen && type === "invite";
  const { server } = data;

  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Tạo URL mời đầy đủ
  const inviteUrl = `${origin}/invite/${server?.inviteCode}`;

  // Hàm xử lý khi click nút Copy
  const onCopy = () => {
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 1000); // Reset trạng thái copy sau 1 giây
  };

  // Hàm xử lý khi click nút Generate New Link
  const onNew = async () => {
    if (!server) return;

    try {
      setIsLoading(true);
      const updatedServer = await refreshInviteCode(apiClient, server.id);

      // Mở lại modal với dữ liệu server đã được cập nhật
      // Điều này sẽ làm cho inviteUrl tự động cập nhật
      onOpen("invite", { server: updatedServer });
      toast.success("New invite link generated!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to generate a new link.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 dark:border-white/10">
          <DialogTitle className="text-xl font-bold">
            Invite Friends
          </DialogTitle>
        </DialogHeader>
        <div className="p-6">
          <Label className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
            Server invite link
          </Label>
          <div className="mt-2 flex items-center gap-x-2">
            <Input
              disabled={isLoading}
              className="border-none bg-zinc-200/80 text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#111214] dark:text-zinc-100"
              value={inviteUrl}
              readOnly
            />
            <Button disabled={isLoading} onClick={onCopy} size="icon" className="bg-indigo-600 text-white hover:bg-indigo-500">
              {copied ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </Button>
          </div>
          <Button
            onClick={onNew}
            disabled={isLoading}
            variant="link"
            size="sm"
            className="mt-4 px-0 text-xs text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            Generate a new link
            <RefreshCw className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
