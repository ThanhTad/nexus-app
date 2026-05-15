"use client";

import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, SendHorizontal, Smile, X } from "lucide-react";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useSocket } from "@/components/providers/socket-provider";
import { useRef, useEffect } from "react";
import { useModalStore } from "@/hooks/use-modal-store";
import TextareaAutosize from "react-textarea-autosize";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";
import dynamic from "next/dynamic";
import { Channel, FullServer } from "@/types";
import { SOCKET_EVENTS } from "@/lib/constants";
import { useChatReplyStore } from "@/hooks/use-chat-reply-store";
import { cn } from "@/lib/utils";

interface ChannelChatInputProps {
  type: "channel";
  name: string;
  query: { serverId: string; channelId: string };
  server: FullServer;
  channel: Channel;
}

interface ConversationChatInputProps {
  type: "conversation";
  name: string;
  query: { conversationId: string };
  server?: never;
  channel?: never;
}

type ChatInputProps = ChannelChatInputProps | ConversationChatInputProps;

const formSchema = z.object({
  content: z.string().min(1),
});

const DynamicEmojiPicker = dynamic(
  () => import("@/components/chat/dynamic-emoji-picker"),
  {
    ssr: false,
    loading: () => (
      <div className="flex justify-center items-center w-full h-full">
        <Loader2 className="h-6 w-6 text-zinc-400 animate-spin" />
      </div>
    ),
  },
);

export const ChatInput = ({
  query,
  name,
  type,
  server,
  channel,
}: ChatInputProps) => {
  const { socket } = useSocket();
  const { onOpen } = useModalStore();
  const { replyingTo, setReply } = useChatReplyStore();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: "" },
  });

  const typingRef = useRef(false);
  const contentValue = useWatch({ control: form.control, name: "content" });
  const isLoading = form.formState.isSubmitting;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!socket || !values.content) return;

    if (type === "channel") {
      socket.emit(SOCKET_EVENTS.stopTyping, { channelId: query.channelId });
      typingRef.current = false;

      socket.emit(SOCKET_EVENTS.sendMessage, {
        content: values.content,
        channelId: query.channelId,
        serverId: query.serverId,
        replyToId: replyingTo?.id,
      });
    } else {
      socket.emit(SOCKET_EVENTS.sendDirectMessage, {
        content: values.content,
        conversationId: query.conversationId,
        replyToId: replyingTo?.id,
      });
    }

    form.reset();
    setReply(null);
  };

  useEffect(() => {
    if (!socket || !contentValue) return;
    if (type !== "channel") return;

    if (!typingRef.current) {
      typingRef.current = true;
      socket.emit(SOCKET_EVENTS.startTyping, { channelId: query.channelId });
    }

    const timeout = setTimeout(() => {
      if (typingRef.current) {
        socket.emit(SOCKET_EVENTS.stopTyping, { channelId: query.channelId });
        typingRef.current = false;
      }
    }, 500);

    return () => clearTimeout(timeout);
  }, [contentValue, socket, query, type]);

  const handleEmojiSelect = (emoji: string) => {
    const currentText = form.getValues("content") ?? "";
    form.setValue("content", currentText + emoji, {
      shouldValidate: true,
      shouldDirty: true,
      shouldTouch: true,
    });
  };
  const isDisabled = !socket;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="shrink-0 bg-white dark:bg-[var(--nexus-main)]">
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div className="relative px-4 pb-4 pt-2">
                  {/* 🆕 THANH HIỂN THỊ TRẠNG THÁI REPLY */}
                  {replyingTo && (
                    <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-zinc-300/70 bg-zinc-200/90 px-4 py-2 text-zinc-600 dark:border-white/10 dark:bg-[#232428] dark:text-zinc-400">
                      <span className="truncate text-xs font-semibold">
                        Replying to @{replyingTo.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => setReply(null)}
                        className="ml-3 rounded p-0.5 transition hover:bg-zinc-300/70 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                        aria-label="Cancel reply"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex items-end gap-2 border border-zinc-300/70 bg-zinc-200/90 px-2 py-2 shadow-sm transition focus-within:border-indigo-400/70 focus-within:ring-2 focus-within:ring-indigo-400/20 dark:border-white/10 dark:bg-[var(--nexus-surface)]",
                      replyingTo ? "rounded-b-lg rounded-t-none" : "rounded-lg",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => onOpen("messageFile", { server, channel })}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-300/70 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                      disabled={isDisabled}
                      aria-label="Attach file"
                    >
                      <Plus className="h-5 w-5" />
                    </button>

                    <TextareaAutosize
                      {...field}
                      minRows={1}
                      maxRows={6}
                      placeholder={`Message #${name}`}
                      disabled={isLoading || isDisabled}
                      className="min-h-8 flex-1 resize-none border-none bg-transparent py-1 text-sm leading-6 text-zinc-800 placeholder:text-zinc-500 focus:outline-none focus:ring-0 disabled:cursor-not-allowed dark:text-zinc-100 dark:placeholder:text-zinc-400"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          form.handleSubmit(onSubmit)();
                        }
                      }}
                    />

                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="flex h-8 w-8 items-center justify-center rounded-md text-zinc-500 transition hover:bg-zinc-300/70 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 dark:text-zinc-300 dark:hover:bg-white/10 dark:hover:text-white"
                          aria-label="Pick emoji"
                        >
                          <Smile className="h-5 w-5" />
                        </button>
                      </PopoverTrigger>
                      <PopoverContent
                        side="top"
                        sideOffset={10}
                        className="p-0 border-none w-80 h-96 bg-transparent shadow-none mb-2"
                      >
                        <DynamicEmojiPicker onEmojiSelect={handleEmojiSelect} />
                      </PopoverContent>
                    </Popover>

                    <button
                      type="submit"
                      disabled={isLoading || isDisabled}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-indigo-500 transition hover:bg-indigo-500/10 hover:text-indigo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Send message"
                    >
                      <SendHorizontal className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </FormControl>
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
};
