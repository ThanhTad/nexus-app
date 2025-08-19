"use client";

import { useForm } from "react-hook-form";
import * as z from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import axios from "axios";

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
import { useAuth } from "@clerk/nextjs";

// Zod schema để validate form
const formSchema = z.object({
  name: z.string().min(1, { message: "Server name is required." }),
  imageUrl: z.string().min(1, { message: "Server image is required." }),
});

export const CreateServerModal = () => {
  // Lấy trạng thái và hàm từ store
  const { isOpen, onClose, type } = useModalStore();

  const queryClient = useQueryClient();

  const { getToken } = useAuth();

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
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      const token = await getToken();
      return axios.post("/api/servers", values, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
    },
    // Xử lý khi mutation thành công
    onSuccess: () => {
      // Vô hiệu hóa cache cho query có key là "servers"
      // Điều này sẽ khiến React Query tự động fetch lại dữ liệu mới nhất cho danh sách server
      queryClient.invalidateQueries({ queryKey: ["servers"] });

      form.reset();
      onClose();
      // Bạn vẫn có thể dùng router.refresh() ở đây nếu các component khác cần cập nhật,
      // nhưng đối với danh sách server, invalidateQueries là đủ.
      // Hoặc có thể không cần refresh gì cả, React Query sẽ lo.
    },
    // Xử lý khi có lỗi
    onError: (error) => {
      // Có thể hiển thị thông báo lỗi cho người dùng ở đây (ví dụ: dùng toast)
      console.error("Failed to create server:", error);
    },
  });

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    console.log("Submitting form with values:", values);
    mutate(values);
  };

  const handleClose = () => {
    form.reset();
    onClose();
  };

  return (
    <Dialog open={isModalOpen} onOpenChange={handleClose}>
      <DialogContent
        className="
    p-0 overflow-hidden animate-fade-in-up rounded-2xl shadow-2xl
    bg-white text-zinc-900
    dark:bg-gradient-to-br dark:from-zinc-900 dark:via-zinc-950 dark:to-black dark:text-zinc-100
  "
      >
        <DialogHeader className="pt-8 px-6 border-b border-zinc-200 dark:border-zinc-800">
          <DialogTitle className="text-2xl text-center font-bold text-indigo-600 dark:text-indigo-400">
            Customize your server
          </DialogTitle>
          <DialogDescription className="text-center text-zinc-500 dark:text-zinc-400">
            Give your server a personality with a name and an image. You can
            always change it later.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="space-y-8 px-6">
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
                          onChange={(url) => {
                            console.log("Image URL changed:", url);
                            field.onChange(url);
                          }}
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
                    <FormLabel className="uppercase text-xs font-bold text-zinc-500 dark:text-zinc-400">
                      Server name
                    </FormLabel>
                    <FormControl>
                      <Input
                        disabled={isPending}
                        className="
                    bg-zinc-50 text-zinc-900 border-0 
                    focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-0
                    dark:bg-zinc-800 dark:text-zinc-100
                  "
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
              className="
          px-6 py-4 border-t border-zinc-200 dark:border-zinc-800
          bg-zinc-50 dark:bg-zinc-900
        "
            >
              <Button
                type="submit"
                variant="default"
                disabled={isPending}
                className="
            bg-indigo-600 hover:bg-indigo-700 text-white
            dark:bg-indigo-500 dark:hover:bg-indigo-600
          "
              >
                Create
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};
