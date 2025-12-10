// src/components/chat/chat-item.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { MemberRole, MessageWithMemberWithProfile } from "@/types";
import z from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useParams } from "next/navigation";
import qs from "query-string";
import { cn } from "@/lib/utils";
import { formatTimestamp } from "@/lib/date-format";

import { useCurrentMember } from "../providers/member-provider";
import { useApiClient } from "@/hooks/use-api-client";
import { useModalStore } from "@/hooks/use-modal-store";

import { UserAvatar } from "@/components/user-avatar";
import { ActionTooltip } from "@/components/action-tooltip";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Edit, ShieldAlert, ShieldCheck, Trash } from "lucide-react";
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

  useEffect(() => {
    form.reset({ content: initialContent });
  }, [initialContent, form]);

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
      toast.success("Message updated!");
      if (typeof channelId === "string") {
        queryClient.invalidateQueries({
          queryKey: QUERY_KEYS.chatMessages(channelId),
        });
      }
      onSuccess();
    },
    onError: (error) => {
      console.error("Failed to edit message:", error);
      toast.error("Failed to edit message.");
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    mutate(values);
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onSuccess();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSuccess]);

  return (
    <Form {...form}>
      <form
        className="flex items-center w-full gap-x-2 pt-2"
        onSubmit={form.handleSubmit(onSubmit)}
      >
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem className="flex-1">
              <FormControl>
                <div className="relative w-full">
                  <Input
                    autoFocus
                    disabled={isPending}
                    className="p-2 bg-zinc-200/90 dark:bg-zinc-700/75 border-none focus-visible:ring-0 focus-visible:ring-offset-0 text-zinc-600 dark:text-zinc-200"
                    placeholder="Edited message"
                    {...field}
                  />
                </div>
              </FormControl>
            </FormItem>
          )}
        />
        <Button disabled={isPending} size="sm" type="submit">
          Save
        </Button>
      </form>
      <span className="text-[10px] mt-1 text-zinc-400">
        Press escape to cancel, enter to save
      </span>
    </Form>
  );
};

interface ChatItemProps {
  message: MessageWithMemberWithProfile;
  isFirstInGroup: boolean;
}

export const ChatItem = React.memo(
  ({ message, isFirstInGroup }: ChatItemProps) => {
    const { member: currentMember } = useCurrentMember();
    const [isEditing, setIsEditing] = useState(false);
    const params = useParams();
    const apiClient = useApiClient();
    const { onOpen } = useModalStore();

    const { member, content, updatedAt, createdAt, deleted, fileUrl } = message;
    const { profile } = member;

    const isAdmin = currentMember.role === MemberRole.ADMIN;
    const isModerator = currentMember.role === MemberRole.MODERATOR;
    const isOwner = currentMember.id === member.id;
    const canDeleteMessage = !deleted && (isAdmin || isModerator || isOwner);
    const canEditMessage = !deleted && isOwner && !fileUrl;

    const timestamp = formatTimestamp(createdAt);
    const isEdited =
      new Date(updatedAt).getTime() !== new Date(createdAt).getTime();

    const handleDelete = useCallback(() => {
      onOpen("deleteMessage", {
        apiUrl: `/api/channels/${params?.channelId}/messages/${message.id}`,
        query: { serverId: params?.serverId as string },
      });
    }, [onOpen, params?.channelId, params?.serverId, message.id]);

    const handleEdit = useCallback(() => {
      setIsEditing(true);
    }, []);

    if (!params?.channelId || !params?.serverId) {
      return null;
    }

    return (
      <div
        className={cn(
          "relative group flex items-center hover:bg-black/5 py-1 pl-2 pr-4 transition w-full",
          isFirstInGroup ? "mt-4" : "mt-1"
        )}
      >
        <div className="group flex gap-x-2 items-start w-full">
          <div className="w-10 flex-shrink-0 flex justify-center">
            {isFirstInGroup ? (
              <div className="cursor-pointer hover:drop-shadow-md transition">
                <UserAvatar src={profile.imageUrl} userId={profile.userId} />
              </div>
            ) : (
              <div className="w-10" />
            )}
          </div>
          <div className="flex flex-col w-full">
            {isFirstInGroup && (
              <div className="flex items-center gap-x-2">
                <div className="flex items-center">
                  <p className="font-semibold text-sm hover:underline cursor-pointer">
                    {profile.name}
                  </p>
                  <ActionTooltip label={member.role}>
                    {roleIconMap[member.role]}
                  </ActionTooltip>
                </div>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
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
              <p
                className={cn(
                  "text-sm",
                  deleted
                    ? "italic text-zinc-500 dark:text-zinc-400 text-xs mt-1"
                    : "text-zinc-600 dark:text-zinc-300"
                )}
              >
                {content}
                {isEdited && !deleted && (
                  <span className="text-[10px] mx-2 text-zinc-500 dark:text-zinc-400">
                    (edited)
                  </span>
                )}
              </p>
            )}
          </div>
        </div>

        {canDeleteMessage && !isEditing && (
          <div className="hidden group-hover:flex items-center gap-x-2 absolute p-1 top-2 right-5 bg-white dark:bg-zinc-800 border rounded-sm">
            {canEditMessage && (
              <ActionTooltip label="Edit">
                <Edit
                  onClick={handleEdit}
                  className="cursor-pointer ml-auto w-4 h-4 text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
                />
              </ActionTooltip>
            )}
            <ActionTooltip label="Delete">
              <Trash
                onClick={handleDelete}
                className="cursor-pointer ml-auto w-4 h-4 text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
              />
            </ActionTooltip>
          </div>
        )}
      </div>
    );
  }
);

ChatItem.displayName = "ChatItem";
