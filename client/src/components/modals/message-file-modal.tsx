"use client";

import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { FileUpload } from "@/components/file-upload";
import { useModalStore } from "@/hooks/use-modal-store";
import { useSocket } from "@/components/providers/socket-provider";

// Schema để validate rằng file đã được upload
const formSchema = z.object({
  fileUrl: z.string().min(1, {
    message: "Attachment is required.",
  }),
});

export const MessageFileModal = () => {
  // Lấy trạng thái từ Zustand store đã được cải tiến
  const { isOpen, onClose, type, data } = useModalStore();
  const { socket } = useSocket();

  // Xác định xem modal này có nên mở hay không
  const isModalOpen = isOpen && type === "messageFile";

  // Lấy dữ liệu cần thiết từ `data` của store một cách an toàn
  // Giả sử onOpen("messageFile", { server, channel }) được gọi
  const { server, channel } = data;

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      fileUrl: "",
    },
  });

  // Hàm xử lý khi đóng modal
  const handleClose = () => {
    form.reset();
    onClose();
  };

  const isLoading = form.formState.isSubmitting;

  // Hàm xử lý khi submit form
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    // Đảm bảo có đủ thông tin cần thiết trước khi gửi
    if (!socket || !server || !channel) {
      console.error("Socket, Server, or Channel data is missing!");
      return;
    }

    try {
      // Gửi tin nhắn chứa file qua sự kiện 'sendMessage' của Socket.IO
      socket.emit("sendMessage", {
        content: values.fileUrl,
        fileUrl: values.fileUrl,
        channelId: channel.id,
        serverId: server.id,
      });

      // Reset form và đóng modal
      form.reset();
      onClose();
    } catch (error) {
      console.error("Failed to send file message:", error);
    }
  };

  // Nếu modal không mở hoặc không có dữ liệu cần thiết, không render gì cả
  if (!isModalOpen || !server || !channel) {
    return null;
  }

  return (
    <Dialog open={isModalOpen} onOpenChange={handleClose}>
      <DialogContent className="overflow-hidden border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100">
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 dark:border-white/10">
          <DialogTitle className="text-xl font-bold">
            Add an attachment
          </DialogTitle>
          <DialogDescription className="text-zinc-500 dark:text-zinc-400">
            Send a file to #{channel.name}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-8 px-6">
              <div className="flex items-center justify-center text-center">
                <FormField
                  control={form.control}
                  name="fileUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        {/* 
                          Sử dụng component FileUpload đã được nâng cấp.
                          Endpoint 'messageFile' cần được tạo trong UploadThing.
                        */}
                        <FileUpload
                          endpoint="messageFile"
                          value={field.value}
                          onChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>
            <DialogFooter className="border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#18191c]">
              <Button variant="default" disabled={isLoading} className="bg-indigo-600 text-white hover:bg-indigo-500">
                Send
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
