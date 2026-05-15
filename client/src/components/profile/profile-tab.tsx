"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { ProfileAvatar } from "./profile-avatar";
import type { SimpleUser } from "@/app/(main)/(routes)/profile/page";

export const ProfileTab = ({ user }: { user: SimpleUser }) => {
  const { user: clientUser, isLoaded } = useUser();
  const [firstName, setFirstName] = useState(user.firstName ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isLoaded || !clientUser) {
    return <div>Đang tải...</div>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await clientUser.update({ firstName, lastName });
      toast.success("Cập nhật thông tin thành công!");
    } catch (error) {
      console.error(error);
      toast.error("Đã có lỗi xảy ra.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const fallback = (user.firstName?.[0] ?? "") + (user.lastName?.[0] ?? "");

  return (
    <Card className="border-zinc-200 bg-zinc-100/70 shadow-none dark:border-white/10 dark:bg-[#232428]">
      <CardHeader>
        <CardTitle>Thông tin cá nhân</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center justify-center mb-4">
            <ProfileAvatar imageUrl={user.imageUrl} fallback={fallback} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">Tên</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="border-none bg-white text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 dark:bg-[#111214] dark:text-zinc-100"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">Họ</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="border-none bg-white text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/50 dark:bg-[#111214] dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 text-white hover:bg-indigo-500">
              {isSubmitting ? "Đang lưu..." : "Lưu thay đổi"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};
