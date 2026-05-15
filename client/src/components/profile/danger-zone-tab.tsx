"use client";

import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useModalStore } from "@/hooks/use-modal-store";

export const DangerZoneTab = () => {
  const { user } = useUser();
  const router = useRouter();
  const { onOpen } = useModalStore();

  const handleDeleteAccount = async () => {
    if (!user) return;
    try {
      await user.delete();
      toast.success("Your account has been deleted.");
      router.push("/");
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete account.");
    }
  };

  const onConfirmDelete = () => {
    onOpen("deleteAccount", {
      onConfirm: handleDeleteAccount,
    });
  };

  return (
    <Card className="border-rose-500/40 bg-rose-500/5 shadow-none">
      <CardHeader>
        <CardTitle className="text-rose-500">Vùng nguy hiểm</CardTitle>
        <CardDescription>
          Các hành động sau đây không thể hoàn tác. Hãy chắc chắn trước khi tiếp
          tục.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between gap-4 rounded-lg bg-white p-4 dark:bg-[#111214]">
          <div>
            <p className="font-semibold">Xóa tài khoản</p>
            <p className="text-sm text-muted-foreground">
              Tất cả dữ liệu của bạn sẽ bị xóa vĩnh viễn.
            </p>
          </div>
          <Button variant="destructive" onClick={onConfirmDelete}>
            Xóa tài khoản
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
