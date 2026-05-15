"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useModalStore } from "@/hooks/use-modal-store";
import { MemberWithProfile, ServerWithMembersWithProfiles } from "@/types";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ServerMember } from "../server/server-member";

export const MembersModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();

  const isModalOpen = isOpen && type === "members";
  const { server, currentMember } = data as {
    server?: ServerWithMembersWithProfiles;
    currentMember?: MemberWithProfile;
  };

  if (!isModalOpen || !server) {
    return null;
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 dark:border-white/10">
          <DialogTitle className="text-xl font-bold">
            Manage Members
          </DialogTitle>
          <DialogDescription className="text-zinc-500 dark:text-zinc-400">
            {server?.members?.length} Members
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-[460px] px-4 py-4">
          <div className="space-y-1 rounded-xl bg-zinc-100/70 p-2 dark:bg-[#111214]">
            {server?.members?.map((member) => (
              <ServerMember
                key={member.id}
                currentMember={currentMember}
                member={member}
                server={server}
              />
            ))}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
