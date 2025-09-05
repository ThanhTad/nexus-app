"use client";

import { useForm, useWatch } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus } from "lucide-react";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { useSocket } from "@/components/providers/socket-provider";
import { useRef, useEffect } from "react";
import { useModalStore } from "@/hooks/use-modal-store";
import TextareaAutosize from "react-textarea-autosize";
import { EmojiPicker } from "frimousse";
import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

interface ChannelChatInputProps {
  type: "channel";
  name: string;
  query: { serverId: string; channelId: string };
}

interface ConversationChatInputProps {
  type: "conversation";
  name: string;
  query: { conversationId: string };
}

type ChatInputProps = ChannelChatInputProps | ConversationChatInputProps;

const formSchema = z.object({
  content: z.string().min(1),
});

export const ChatInput = ({ query, name, type }: ChatInputProps) => {
  const { socket } = useSocket();
  const { onOpen } = useModalStore();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { content: "" },
  });

  const typingRef = useRef(false);
  const contentValue = useWatch({ control: form.control, name: "content" });
  const isLoading = form.formState.isSubmitting;

  // gửi tin nhắn
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!socket || !values.content) return;

    if (type === "channel") {
      socket.emit("stopTyping", { channelId: query.channelId });
      typingRef.current = false;
      socket.emit("sendMessage", {
        content: values.content,
        channelId: query.channelId,
        serverId: query.serverId,
      });
    } else {
      socket.emit("sendDirectMessage", {
        content: values.content,
        conversationId: query.conversationId,
      });
    }

    form.reset();
  };

  // Typing indicator debounce
  useEffect(() => {
    if (!socket || !contentValue) return;
    if (type !== "channel") return;

    if (!typingRef.current) {
      typingRef.current = true;
      socket.emit("startTyping", { channelId: query.channelId });
    }

    const timeout = setTimeout(() => {
      if (typingRef.current) {
        socket.emit("stopTyping", { channelId: query.channelId });
        typingRef.current = false;
      }
    }, 500); // debounce 500ms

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
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormControl>
                <div className="px-4 py-3">
                  {/* container input + buttons */}
                  <div className="flex items-end gap-2 bg-[#383a40] dark:bg-[#2b2d31] rounded-lg px-2 py-1.5">
                    {/* nút thêm file */}
                    <button
                      type="button"
                      onClick={() => onOpen("messageFile", { query })}
                      className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-[#404249] transition"
                      disabled={isDisabled}
                    >
                      <Plus className="h-5 w-5 text-zinc-400" />
                    </button>

                    {/* textarea autosize */}
                    <TextareaAutosize
                      {...field}
                      minRows={1}
                      maxRows={6}
                      placeholder={`Message #${name}`}
                      disabled={isLoading || isDisabled}
                      className="flex-1 h-[32px] bg-transparent border-none focus:ring-0 focus:outline-none text-zinc-200 leading-[32px] text-sm resize-none"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          form.handleSubmit(onSubmit)();
                        }
                      }}
                    />

                    {/* emoji */}
                    <Popover>
                      <PopoverTrigger asChild>
                        <button
                          type="button"
                          className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-[#404249] transition"
                        >
                          😀
                        </button>
                      </PopoverTrigger>
                      <PopoverContent className="p-2 w-64 h-72 overflow-hidden">
                        <EmojiPicker.Root
                          onEmojiSelect={(emoji) =>
                            handleEmojiSelect(emoji.emoji)
                          }
                        >
                          <EmojiPicker.Search />
                          <EmojiPicker.Viewport>
                            <EmojiPicker.Loading>Loading…</EmojiPicker.Loading>
                            <EmojiPicker.Empty>
                              No emoji found.
                            </EmojiPicker.Empty>
                            <EmojiPicker.List />
                          </EmojiPicker.Viewport>
                        </EmojiPicker.Root>
                      </PopoverContent>
                    </Popover>

                    {/* submit */}
                    <button
                      type="submit"
                      disabled={isLoading || isDisabled}
                      className="h-8 w-8 flex items-center justify-center rounded-full hover:bg-[#404249] transition"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 text-indigo-500"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M5 12h14M12 5l7 7-7 7"
                        />
                      </svg>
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
