"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";
import { useAuth, useUser } from "@clerk/nextjs";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useModalStore } from "@/hooks/use-modal-store";
import { Skeleton } from "@/components/ui/skeleton";
import { Server } from "@/types";

const MePage = () => {
  const { onOpen } = useModalStore();
  const { user } = useUser(); // Lấy thông tin user từ Clerk
  const { getToken, isSignedIn } = useAuth();

  const fetchFirstServer = async (): Promise<Server | null> => {
    try {
      const token = await getToken();
      const { data } = await axios.get("/api/servers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      // Trả về server đầu tiên trong danh sách, hoặc null nếu không có
      return data.length > 0 ? data[0] : null;
    } catch (error) {
      console.error("Error fetching first server:", error);
      throw new Error("Failed to fetch data");
    }
  };

  // Sử dụng React Query để fetch server đầu tiên của user
  const { data: firstServer, isLoading } = useQuery({
    queryKey: ["first-server"], // Key duy nhất cho query này
    queryFn: fetchFirstServer,
    // Chỉ chạy query này khi user đã được load
    enabled: isSignedIn,
  });

  // Hiển thị skeleton loader trong khi chờ dữ liệu
  if (isLoading) {
    return (
      <div className="h-full flex flex-col items-center justify-center space-y-4">
        <Skeleton className="h-12 w-1/3" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-10 w-48" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center bg-[#F2F3F5] dark:bg-[#313338] p-4">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-zinc-800 dark:text-zinc-200">
          Welcome back, {user?.firstName || "friend"}!
        </h1>
        <p className="text-zinc-600 dark:text-zinc-400 max-w-md">
          This is your personal space. You can find your direct messages and
          friends here. Ready to start a new community?
        </p>

        {/* Chỉ hiển thị gợi ý nếu user chưa có server nào */}
        {!firstServer && (
          <div className="pt-4">
            <p className="mb-2 text-sm text-zinc-500">
              It looks like you are not in any servers yet.
            </p>
            <Button
              onClick={() => onOpen("createServer")}
              className="bg-[#5865F2] hover:bg-[#4752C4] text-white"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create Your First Server
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MePage;
