"use client";

import React, { useEffect, useState } from "react";
import { DirectMessage, MemberRole, MessageWithMemberWithProfile } from "@/types";
import z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams } from "next/navigation";
import qs from "query-string";
import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/date-format";
import { useCurrentMember } from "../providers/member-provider";
import { useApiClient } from "@/hooks/use-api-client";
import { useModalStore } from "@/hooks/use-modal-store";
import { useChatReplyStore } from "@/hooks/use-chat-reply-store";

import { UserAvatar } from "@/components/user-avatar";
import { ActionTooltip } from "@/components/action-tooltip";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Edit,
  ShieldAlert,
  ShieldCheck,
  Trash,
  FileIcon,
  Reply,
} from "lucide-react";
import { toast } from "sonner";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/lib/constants";

const formSchema = z.object({
  content: z.string().min(1, { message: "Content cannot be empty." }),
});

const roleIconMap = {
  GUEST: null,
  MODERATOR: <ShieldCheck className="h-4 w-4 ml-2 text-indigo-500" />,
  ADMIN: <ShieldAlert className="h-4 w-4 ml-2 text-rose-500" />,
};

interface ChatItemEditFormProps {
  messageId: string;
  channelId?: string | string[];
  serverId?: string | string[];
  initialContent: string;
  onSuccess: () => void;
  apiClient: ReturnType<typeof useApiClient>;
}

const ChatItemEditForm: React.FC<ChatItemEditFormProps> = ({
  messageId,
  channelId,
  serverId,
  initialContent,
  onSuccess,
  apiClient,
}) => {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: initialContent },
  });
  const queryClient = useQueryClient();

  const { mutate, isPending } = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const url = qs.stringifyUrl({
        url: `/api/channels/${channelId}/messages/${messageId}`,
        query: { serverId },
      });
      const response = await apiClient.patch(url, values);
      return response.data;
    },
    onSuccess: () => {
      if (typeof channelId === "string") {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.chatMessages(channelId),
        });
      }
      onSuccess();
    },
    onError: () => toast.error("Failed to edit message."),
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onSuccess();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSuccess]);

  return (
    <Form {...form}>
      <form
        className="flex w-full items-center gap-x-2 pt-2"
        onSubmit={form.handleSubmit((v) => mutate(v))}
      >
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormControl>
                <Input
                  autoFocus
                  disabled={isPending}
                  className="border-none bg-zinc-200/90 p-2 text-zinc-700 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#232428] dark:text-zinc-200"
                  placeholder="Edited message"
                  {...field}
                />
              </FormControl>
            </FormItem>
          )}
        />
        <Button disabled={isPending} size="sm" type="submit">
          Save
        </Button>
      </form>
      <span className="mt-1 text-[10px] text-zinc-400">
        Press escape to cancel, enter to save
      </span>
    </Form>
  );
};

interface ChatItemProps {
  message: MessageWithMemberWithProfile | DirectMessage;
  isFirstInGroup: boolean;
  type: "channel" | "conversation";
  currentProfileId?: string;
}

const isChannelMessage = (
  message: MessageWithMemberWithProfile | DirectMessage,
): message is MessageWithMemberWithProfile => "member" in message;

const getReplyProfile = (
  replyTo: MessageWithMemberWithProfile["replyTo"] | DirectMessage["replyTo"],
) => {
  if (!replyTo) return null;
  return "member" in replyTo ? replyTo.member.profile : replyTo.profile;
};

export const ChatItem = React.memo(
  ({ message, isFirstInGroup, type, currentProfileId }: ChatItemProps) => {
    const { member: currentMember } = useCurrentMember();
    const [isEditing, setIsEditing] = useState(false);
    const params = useParams();
    const apiClient = useApiClient();
    const { onOpen } = useModalStore();
    const { setReply } = useChatReplyStore();

    const { content, createdAt, deleted, fileUrl } = message;
    const member = isChannelMessage(message) ? message.member : null;
    const profile = isChannelMessage(message) ? message.member.profile : message.profile;

    const isAdmin = currentMember?.role === MemberRole.ADMIN;
    const isModerator = currentMember?.role === MemberRole.MODERATOR;
    const isOwner = isChannelMessage(message)
      ? currentMember?.id === member?.id
      : currentProfileId === message.profileId;
    const canModerateChannelMessage = type === "channel" && (isAdmin || isModerator);

    const canDeleteMessage =
      !deleted && type === "channel" && (canModerateChannelMessage || isOwner);
    const canEditMessage = !deleted && type === "channel" && isOwner && !fileUrl;
    const canReplyMessage = !deleted;
    const hasMessageActions =
      canReplyMessage || canEditMessage || canDeleteMessage;

    const timestamp = formatTimestamp(createdAt);
    const isEdited = message.isEdited;

    // Xử lý phân loại File đính kèm
    const fileType = fileUrl?.split(".").pop();
    const isPdf = fileType === "pdf" && fileUrl;
    const isImage = !isPdf && fileUrl;

    const replyProfile = getReplyProfile(message.replyTo);

    return (
      <div
        className={cn(
          "group relative flex w-full items-start px-4 py-0.5 transition hover:bg-zinc-100/80 dark:hover:bg-white/[0.04]",
          isFirstInGroup ? "mt-4" : "mt-0.5",
        )}
      >
        <div className="flex w-full items-start gap-x-3">
          <div className="flex w-10 flex-shrink-0 justify-center pt-0.5">
            {isFirstInGroup ? (
              <div className="cursor-pointer transition hover:drop-shadow-md">
                <UserAvatar src={profile.imageUrl} userId={profile.userId} />
              </div>
            ) : (
              <div className="w-10" />
            )}
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            {message.replyTo && (
              <div className="group/reply relative mb-1 flex min-w-0 items-center gap-x-2 text-xs text-zinc-500 before:absolute before:-left-[34px] before:top-1/2 before:h-[10px] before:w-[28px] before:rounded-tl-md before:border-l-2 before:border-t-2 before:border-zinc-300 before:content-[''] dark:text-zinc-400 dark:before:border-zinc-600">
                {replyProfile && (
                  <UserAvatar
                    src={replyProfile.imageUrl}
                    userId={replyProfile.userId}
                    className="h-4 w-4 md:h-4 md:w-4"
                  />
                )}
                <span className="font-semibold hover:underline cursor-pointer">
                  @{replyProfile?.name ?? "Unknown"}
                </span>
                <span className="max-w-[200px] truncate md:max-w-[400px]">
                  {message.replyTo.deleted ? (
                    <em className="italic text-zinc-400">
                      (Original message deleted)
                    </em>
                  ) : (
                    message.replyTo.content
                  )}
                </span>
              </div>
            )}

            {isFirstInGroup && (
              <div className="flex min-w-0 items-center gap-x-2">
                <div className="flex items-center">
                  <p className="cursor-pointer truncate text-sm font-semibold text-zinc-900 hover:underline dark:text-zinc-100">
                    {profile.name}
                  </p>
                  {member && (
                    <ActionTooltip label={member.role}>
                      {roleIconMap[member.role]}
                    </ActionTooltip>
                  )}
                </div>
                <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
                  {timestamp}
                </span>
              </div>
            )}

            {isEditing ? (
              <ChatItemEditForm
                messageId={message.id}
                channelId={params?.channelId}
                serverId={params?.serverId}
                initialContent={content}
                apiClient={apiClient}
                onSuccess={() => setIsEditing(false)}
              />
            ) : (
              <div
                className={cn(
                  "text-sm mt-1",
                  deleted
                    ? "italic text-zinc-500 dark:text-zinc-400 text-xs mt-1"
                    : "text-zinc-700 dark:text-zinc-300",
                )}
              >
                {/* RENDER HÌNH ẢNH */}
                {isImage && (
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative mb-2 mt-2 flex h-48 w-48 items-center overflow-hidden rounded-lg border border-zinc-200 bg-secondary shadow-sm transition hover:opacity-95 dark:border-white/10"
                  >
                    <Image
                      src={fileUrl}
                      alt="Attachment"
                      fill
                      className="object-cover"
                    />
                  </a>
                )}
                {/* RENDER PDF */}
                {isPdf && (
                  <div className="relative mb-2 mt-2 flex w-fit items-center rounded-lg border border-zinc-200 bg-zinc-200/80 p-2 dark:border-white/10 dark:bg-[#232428]">
                    <FileIcon className="h-10 w-10 fill-indigo-200 stroke-indigo-400" />
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-2 text-sm text-indigo-500 dark:text-indigo-400 hover:underline"
                    >
                      PDF Attachment
                    </a>
                  </div>
                )}

                {/* RENDER MARKDOWN TEXT */}
                <div className="prose prose-sm max-w-none break-words dark:prose-invert prose-p:m-0 prose-pre:my-2">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      p: ({ node, ...props }) => {
                        void node;
                        return <span {...props} />;
                      },
                      a: ({ node, ...props }) => {
                        void node;
                        return (
                          <a
                            {...props}
                            className="text-blue-500 hover:underline"
                            target="_blank"
                          />
                        );
                      },
                      code: ({ node, className, children, ...props }) => {
                        void node;
                        const isInline = !className;
                        return isInline ? (
                          <code
                            className="rounded bg-zinc-200 px-1.5 py-0.5 font-mono text-[13px] dark:bg-[#232428]"
                            {...props}
                          >
                            {children}
                          </code>
                        ) : (
                          <pre className="mt-2 overflow-x-auto rounded-lg border border-zinc-700/50 bg-[#232428] p-3 text-zinc-200">
                            <code className="font-mono text-[13px]" {...props}>
                              {children}
                            </code>
                          </pre>
                        );
                      },
                    }}
                  >
                    {content}
                  </ReactMarkdown>
                </div>

                {isEdited && !deleted && (
                  <span className="mx-2 text-[10px] text-zinc-500 dark:text-zinc-400">
                    (edited)
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* TOOLBAR KHI HOVER */}
        {!isEditing && hasMessageActions && (
          <div className="absolute right-5 top-0 hidden items-center gap-x-1 rounded-md border border-zinc-200 bg-white p-1 shadow-lg group-hover:flex dark:border-white/10 dark:bg-[#111214]">
            {canReplyMessage && (
              <ActionTooltip label="Reply">
                <Reply
                  onClick={() =>
                    setReply({ id: message.id, name: profile.name, content })
                  }
                  className="h-4 w-4 cursor-pointer text-zinc-500 transition hover:text-zinc-700 dark:hover:text-zinc-200"
                />
              </ActionTooltip>
            )}
            {canEditMessage && (
              <ActionTooltip label="Edit">
                <Edit
                  onClick={() => setIsEditing(true)}
                  className="h-4 w-4 cursor-pointer text-zinc-500 transition hover:text-zinc-700 dark:hover:text-zinc-200"
                />
              </ActionTooltip>
            )}
            {canDeleteMessage && (
              <ActionTooltip label="Delete">
                <Trash
                  onClick={() =>
                    onOpen("deleteMessage", {
                      apiUrl: `/api/channels/${params?.channelId}/messages/${message.id}`,
                      query: { serverId: params?.serverId as string },
                    })
                  }
                  className="h-4 w-4 cursor-pointer text-rose-500 transition hover:text-rose-600"
                />
              </ActionTooltip>
            )}
          </div>
        )}
      </div>
    );
  },
);

ChatItem.displayName = "ChatItem";
