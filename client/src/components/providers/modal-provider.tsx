"use client";

import { useEffect, useState } from "react";
import { CreateServerModal } from "@/components/modals/create-server-modal";
import { MessageFileModal } from "../modals/message-file-modal";
import { CreateChannelModal } from "../modals/create-channel-modal";
import { InviteModal } from "../modals/invite-modal";
import { MembersModal } from "../modals/members-modal";
import { DeleteMessageModal } from "../modals/delete-message-modal";

export const ModalProvider = () => {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  return (
    <>
      <CreateServerModal />
      <MessageFileModal />
      <CreateChannelModal />
      <InviteModal />
      <MembersModal />
      <DeleteMessageModal />
    </>
  );
};
