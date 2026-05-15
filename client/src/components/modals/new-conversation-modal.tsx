"use client";

import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";

import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { useModalStore } from "@/hooks/use-modal-store";
import { useApiClient } from "@/hooks/use-api-client";
import { createConversation } from "@/lib/api/client/conversations";
import { toast } from "sonner";
import { AxiosError } from "axios";

const formSchema = z.object({
  email: z.string().email({ message: "Please enter a valid email address." }),
});

export const NewConversationModal = () => {
  const { isOpen, onClose, type } = useModalStore();
  const router = useRouter();
  const apiClient = useApiClient();

  const isModalOpen = isOpen && type === "newConversation";

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: { email: "" },
  });

  const isLoading = form.formState.isSubmitting;

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      const conversation = await createConversation(apiClient, values.email);
      toast.success("Conversation started!");
      form.reset();
      onClose();
      // Chuyển hướng thẳng vào phòng chat vừa tạo
      router.push(`/servers/me/${conversation.id}`);
      router.refresh();
    } catch (error: unknown) {
      // Bắt lỗi nếu user không tồn tại hoặc lỗi server
      const axiosError = error as AxiosError<{ message?: string }>;
      const errorMessage =
        axiosError.response?.data?.message ||
        "Failed to start conversation. Please check the email.";
      toast.error(errorMessage);
    }
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={onClose}>
      <DialogContent className="overflow-hidden border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 dark:border-white/10">
          <DialogTitle className="text-xl font-bold">
            Start a Conversation
          </DialogTitle>
          <DialogDescription className="text-zinc-500 dark:text-zinc-400">
            Enter your friend&apos;s email address to start chatting.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-6 px-6">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Friend&apos;s Email
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled={isLoading}
                        className="border-none bg-zinc-200/80 text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#111214] dark:text-zinc-100"
                        placeholder="Enter email address"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter className="border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#18191c]">
              <Button disabled={isLoading} type="submit" className="bg-indigo-600 text-white hover:bg-indigo-500">
                Start Chat
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
