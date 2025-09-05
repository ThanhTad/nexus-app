"use client";

import { MemberRole } from "@/types";
import { MessageWithMemberWithProfile } from "@/types";
import { UserAvatar } from "@/components/user-avatar";
import { ActionTooltip } from "@/components/action-tooltip";
import { Edit, ShieldAlert, ShieldCheck, Trash } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCurrentMember } from "../providers/member-provider";
import { formatTimestamp } from "@/lib/date-format";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useApiClient } from "@/hooks/use-api-client";
import { useForm } from "react-hook-form";
import z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import qs from "query-string";
import { Button } from "../ui/button";
import { Form, FormControl, FormField, FormItem } from "../ui/form";
import { Input } from "../ui/input";
import { useModalStore } from "@/hooks/use-modal-store";

interface ChatItemProps {
  message: MessageWithMemberWithProfile;
  isFirstInGroup: boolean;
}

const formSchema = z.object({
  content: z.string().min(1, { message: "Content cannot be empty." }),
});

// Icon cho vai trò
const roleIconMap = {
  GUEST: null,
  MODERATOR: <ShieldCheck className="h-4 w-4 ml-2 text-indigo-500" />,
  ADMIN: <ShieldAlert className="h-4 w-4 ml-2 text-rose-500" />,
};

export const ChatItem = ({ message, isFirstInGroup }: ChatItemProps) => {
  const { member: currentMember } = useCurrentMember();
  const [isEditing, setIsEditing] = useState(false);
  const params = useParams();
  const apiClient = useApiClient();
  const { onOpen } = useModalStore();

  // Xử lý sự kiện nhấn phím Escape để hủy sửa
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.keyCode === 27) {
        setIsEditing(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: message.content },
  });

  // Reset form nếu tin nhắn được cập nhật từ bên ngoài (qua socket)
  useEffect(() => {
    form.reset({ content: message.content });
  }, [message.content, form]);

  const isLoading = form.formState.isSubmitting;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const url = qs.stringifyUrl({
        url: `/api/channels/${params?.channelId}/messages/${message.id}`,
        query: {
          serverId: params?.serverId,
        },
      });
      await apiClient.patch(url, values);
      setIsEditing(false);
    } catch (error) {
      console.error(error);
    }
  };

  // Lấy member và profile của người gửi tin nhắn
  const { member, content, updatedAt, createdAt, deleted } = message;
  const { profile } = member;

  // Quyền hạn
  const isAdmin = currentMember.role === MemberRole.ADMIN;
  const isModerator = currentMember.role === MemberRole.MODERATOR;
  const isOwner = currentMember.id === member.id;

  const canDeleteMessage =
    !message.deleted && (isAdmin || isModerator || isOwner);
  const canEditMessage = !message.deleted && isOwner && !message.fileUrl;

  // Format thời gian
  const timestamp = formatTimestamp(createdAt);

  return (
    <div
      className={cn(
        "relative group flex items-center hover:bg-black/5 py-1 px-4 transition w-full",
        isFirstInGroup && "mt-4"
      )}
    >
      <div className="group flex gap-x-2 items-start w-full">
        <div className="w-10 flex-shrink-0 flex justify-center">
          {isFirstInGroup ? (
            <div className="cursor-pointer hover:drop-shadow-md transition">
              <UserAvatar src={profile.imageUrl} userId={profile.userId} />
            </div>
          ) : (
            // Khi không phải tin nhắn đầu, render 1 "placeholder" để giữ layout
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
          {/* Logic hiển thị: Form sửa hoặc Nội dung tin nhắn */}
          {!isEditing && (
            <p
              className={cn(
                "text-sm text-zinc-600 dark:text-zinc-300",
                deleted &&
                  "italic text-zinc-500 dark:text-zinc-400 text-xs mt-1"
              )}
            >
              {content}
              {updatedAt.toString() !== createdAt.toString() && !deleted && (
                <span className="text-[10px] mx-2 text-zinc-500 dark:text-zinc-400">
                  (edited)
                </span>
              )}
            </p>
          )}
          {isEditing && (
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
                            disabled={isLoading}
                            className="p-2 bg-zinc-200/90 dark:bg-zinc-700/75 border-none border-0 focus-visible:ring-0 focus-visible:ring-offset-0 text-zinc-600 dark:text-zinc-200"
                            placeholder="Edited message"
                            {...field}
                          />
                        </div>
                      </FormControl>
                    </FormItem>
                  )}
                />
                <Button
                  disabled={isLoading}
                  size="sm"
                  variant="default"
                  type="submit"
                >
                  Save
                </Button>
              </form>
              <span className="text-[10px] mt-1 text-zinc-400">
                Press escape to cancel, enter to save
              </span>
            </Form>
          )}
        </div>
      </div>

      {/* Nút Sửa/Xóa chỉ hiện khi hover */}
      {canDeleteMessage && !isEditing && (
        <div className="hidden group-hover:flex items-center gap-x-2 absolute p-1 top-2 right-5 bg-white dark:bg-zinc-800 border rounded-sm">
          {canEditMessage && (
            <ActionTooltip label="Edit">
              <Edit
                onClick={() => setIsEditing(true)}
                className="cursor-pointer ml-auto w-4 h-4 text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
              />
            </ActionTooltip>
          )}
          <ActionTooltip label="Delete">
            <Trash
              onClick={() =>
                onOpen("deleteMessage", {
                  apiUrl: `/api/channels/${params?.channelId}/messages/${message.id}`,
                  query: {
                    serverId: params?.serverId as string,
                  },
                })
              }
              className="cursor-pointer ml-auto w-4 h-4 text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
            />
          </ActionTooltip>
        </div>
      )}
    </div>
  );
};
