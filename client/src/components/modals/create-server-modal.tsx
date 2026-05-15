"use client";

import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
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
import { FileUpload } from "@/components/file-upload";
import { useModalStore } from "@/hooks/use-modal-store";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useApiClient } from "@/hooks/use-api-client";
import { createServer } from "@/lib/api/client/servers";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useState } from "react";

// Zod schema để validate form
const formSchema = z.object({
  name: z.string().min(1, { message: "Server name is required." }),
  imageUrl: z.string().min(1, { message: "Server image is required." }),
});

export const CreateServerModal = () => {
  const [isImageUploading, setIsImageUploading] = useState(false);
  // Lấy trạng thái và hàm từ store
  const { isOpen, onClose, type } = useModalStore();

  const queryClient = useQueryClient();

  const apiClient = useApiClient();

  const isModalOpen = isOpen && type === "createServer";

  const form = useForm({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      imageUrl: "",
    },
  });

  const { mutate, isPending } = useMutation({
    // Hàm mutation sẽ gọi API
    mutationFn: (values: { name: string; imageUrl: string }) => {
      // Truyền apiClient vào làm tham số đầu tiên
      return createServer(apiClient, values);
    },
    // Xử lý khi mutation thành công
    onSuccess: (newServer) => {
      // Vô hiệu hóa cache cho query có key là "servers"
      // Điều này sẽ khiến React Query tự động fetch lại dữ liệu mới nhất cho danh sách server
      queryClient.invalidateQueries({ queryKey: ["servers"] });

      form.reset();
      setIsImageUploading(false);
      onClose();
      toast.success(`Server "${newServer.name}" created successfully!`);
    },
    // Xử lý khi có lỗi
    onError: (error) => {
      console.error("Failed to create server:", error);
      toast.error("Failed to create server. Please try again later.");
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    mutate(values);
  };

  const handleClose = () => {
    form.reset();
    setIsImageUploading(false);
    onClose();
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={handleClose}>
      <DialogContent
        className="overflow-hidden rounded-2xl border-zinc-200 bg-white p-0 text-zinc-900 shadow-2xl dark:border-white/10 dark:bg-[#1f2125] dark:text-zinc-100"
      >
        <DialogHeader className="border-b border-zinc-200 px-6 py-6 text-center dark:border-white/10">
          <DialogTitle className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
            Customize your server
          </DialogTitle>
          <DialogDescription className="text-center text-zinc-500 dark:text-zinc-400">
            Give your server a personality with a name and an image. You can
            always change it later.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-7 px-6">
              <div className="flex items-center justify-center text-center">
                <FormField
                  control={form.control}
                  name="imageUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl
                        className={
                          form.formState.errors.name ? "animate-shake" : ""
                        }
                      >
                        <FileUpload
                          endpoint="serverImage"
                          value={field.value}
                          onChange={field.onChange}
                          onUploadStateChange={setIsImageUploading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                      Server name
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled={isPending}
                        className="border-none bg-zinc-200/80 text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 focus-visible:ring-offset-0 dark:bg-[#111214] dark:text-zinc-100"
                        placeholder="Enter server name"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter
              className="border-t border-zinc-200 bg-zinc-50 px-6 py-4 dark:border-white/10 dark:bg-[#18191c]"
            >
              <Button
                type="submit"
                variant="default"
                disabled={isPending || isImageUploading}
                className="bg-indigo-600 text-white hover:bg-indigo-500"
              >
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating
                  </>
                ) : isImageUploading ? (
                  "Uploading image"
                ) : (
                  "Create"
                )}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
