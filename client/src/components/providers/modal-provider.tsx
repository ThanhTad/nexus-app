// src/components/modal-provider.tsx
"use client";

import dynamic from "next/dynamic";

const CreateServerModal = dynamic(
  () =>
    import("@/components/modals/create-server-modal").then(
      (mod) => mod.CreateServerModal
    ),
  { ssr: false }
);
const MessageFileModal = dynamic(
  () =>
    import("../modals/message-file-modal").then((mod) => mod.MessageFileModal),
  { ssr: false }
);
const CreateChannelModal = dynamic(
  () =>
    import("../modals/create-channel-modal").then(
      (mod) => mod.CreateChannelModal
    ),
  { ssr: false }
);
const InviteModal = dynamic(
  () => import("../modals/invite-modal").then((mod) => mod.InviteModal),
  { ssr: false }
);
const MembersModal = dynamic(
  () => import("../modals/members-modal").then((mod) => mod.MembersModal),
  { ssr: false }
);
const DeleteMessageModal = dynamic(
  () =>
    import("../modals/delete-message-modal").then(
      (mod) => mod.DeleteMessageModal
    ),
  { ssr: false }
);

const ConfirmModal = dynamic(
  () => import("../modals/confirm-modal").then((mod) => mod.ConfirmModal),
  { ssr: false }
);

export const ModalProvider = () => {
  return (
    <>
      <CreateServerModal />
      <MessageFileModal />
      <CreateChannelModal />
      <InviteModal />
      <MembersModal />
      <DeleteMessageModal />
      <ConfirmModal />
    </>
  );
};
