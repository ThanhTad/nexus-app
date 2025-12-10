"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { useApiClient } from "@/hooks/use-api-client";
import { joinServer } from "@/lib/api/client/servers";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

const InviteCodePage = () => {
  const router = useRouter();
  const params = useParams();
  const apiClient = useApiClient();

  const [message, setMessage] = useState("Joining server...");

  useEffect(() => {
    // Lấy inviteCode từ params
    const inviteCode = params?.inviteCode as string;

    if (!inviteCode) {
      // Nếu không có code, không làm gì cả (hoặc có thể redirect)
      setMessage("Invalid invite code.");
      toast.error("Invalid invite code provided.");
      return;
    }

    const handleJoinServer = async () => {
      try {
        // Gọi hàm API client-side
        const server = await joinServer(apiClient, inviteCode);

        // Nếu thành công, redirect đến server
        if (server) {
          toast.success(`Successfully joined "${server.name}"!`);
          router.push(`/servers/${server.id}`);
        } else {
          setMessage(
            "Failed to join server. The invite link may be invalid or expired."
          );
        }
      } catch (error) {
        console.error("Error joining server:", error);
        const errorMessage =
          "An error occurred while trying to join the server.";
        setMessage(errorMessage);
        toast.error(errorMessage);
      }
    };

    // Gọi hàm ngay khi component được mount
    handleJoinServer();
  }, [params, apiClient, router]); // Dependency array

  // Hiển thị một giao diện loading trong khi xử lý
  return (
    <div className="flex flex-col h-full items-center justify-center">
      <Loader2 className="h-12 w-12 animate-spin text-zinc-500 mb-4" />
      <p className="text-lg text-zinc-600 dark:text-zinc-400">{message}</p>
    </div>
  );
};

export default InviteCodePage;
