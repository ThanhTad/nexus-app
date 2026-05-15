"use client";

import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { ChannelType } from "@/types";

import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useModalStore } from "@/hooks/use-modal-store";
import { useApiClient } from "@/hooks/use-api-client";
import { createChannel } from "@/lib/api/client/channels";
import { useEffect } from "react";
import { toast } from "sonner";
import { useMutation } from "@tanstack/react-query";
import { Hash, Mic, Video } from "lucide-react";

const formSchema = z.object({
  name: z
    .string()
    .min(1, {
      message: "Channel name is required.",
    })
    .refine((name) => name.toLowerCase() !== "general", {
      message: "Channel name cannot be 'general'",
    }),
  type: z.nativeEnum(ChannelType),
});

export const CreateChannelModal = () => {
  const { isOpen, onClose, type, data } = useModalStore();
  const router = useRouter();
  const apiClient = useApiClient();

  const isModalOpen = isOpen && type === "createChannel";
  const { server, channelType } = data;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      type: channelType || ChannelType.TEXT,
    },
  });

  useEffect(() => {
    if (channelType) {
      form.setValue("type", channelType);
    } else {
      form.setValue("type", ChannelType.TEXT);
    }
  }, [channelType, form]);

  const { mutate, isPending } = useMutation({
    mutationFn: (values: z.infer<typeof formSchema>) => {
      if (!server) throw new Error("Server ID is missing!");
      return createChannel(apiClient, server.id, values);
    },
    onSuccess: (newChannel) => {
      toast.success(`Channel "${newChannel.name}" created.`);
      form.reset();
      onClose();
      router.refresh();
    },
    onError: (error) => {
      console.error("Failed to create channel:", error);
      toast.error("Failed to create channel. Please try again.");
    },
  });

  const onSubmit = (values: z.infer<typeof formSchema>) => {
    mutate(values);
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  const channelOptions = [
    { value: ChannelType.TEXT, label: "Text", description: "Messages, files and threads", icon: Hash },
    { value: ChannelType.AUDIO, label: "Voice", description: "Low-latency voice rooms", icon: Mic },
    { value: ChannelType.VIDEO, label: "Video", description: "Camera and screen sessions", icon: Video },
  ];

  return (
    <Dialog open={isModalOpen} onOpenChange={handleClose}>
      <DialogContent className="overflow-hidden border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 text-left dark:border-white/10">
          <DialogTitle className="text-xl font-bold">
            Create Channel
          </DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-6 px-6">
              {/* Ô nhập tên kênh */}
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Channel name
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled={isPending}
                        className="border-none bg-zinc-200/80 text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#111214] dark:text-zinc-100"
                        placeholder="Enter channel name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Lựa chọn loại kênh */}
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Channel Type
                    </FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="grid gap-2"
                      >
                        {channelOptions.map((option) => {
                          const Icon = option.icon;
                          const id = `channel-type-${option.value.toLowerCase()}`;
                          return (
                            <FormItem key={option.value}>
                              <FormControl>
                                <RadioGroupItem id={id} value={option.value} className="peer sr-only" />
                              </FormControl>
                              <FormLabel
                                htmlFor={id}
                                className="flex cursor-pointer items-center gap-3 rounded-lg border border-zinc-200 bg-zinc-100/70 p-3 transition hover:bg-zinc-200/80 peer-data-[state=checked]:border-indigo-500 peer-data-[state=checked]:bg-indigo-500/10 dark:border-white/10 dark:bg-[#111214] dark:hover:bg-white/[0.06]"
                              >
                                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-white text-zinc-500 dark:bg-white/10 dark:text-zinc-300">
                                  <Icon className="h-4 w-4" />
                                </span>
                                <span className="min-w-0">
                                  <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-100">{option.label}</span>
                                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">{option.description}</span>
                                </span>
                              </FormLabel>
                            </FormItem>
                          );
                        })}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter className="border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#18191c]">
              <Button type="submit" disabled={isPending} className="bg-indigo-600 text-white hover:bg-indigo-500">
                {isPending ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
