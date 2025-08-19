"use client";

import { useQuery } from "@tanstack/react-query";
import axios from "axios";

import { NavigationItem } from "./navigation-item";
import { Server } from "@/types";
import { ServerSkeleton } from "../loaders/server-skeleton";
import { useAuth } from "@clerk/nextjs";

export const NavigationServerList = () => {
  const { getToken, isSignedIn } = useAuth();

  const fetchServers = async (): Promise<Server[]> => {
    try {
      const token = await getToken(); // Lấy token
      const response = await axios.get("/api/servers", {
        headers: {
          Authorization: `Bearer ${token}`, // Đính kèm token vào header
        },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching servers:", error);
      // Ném lỗi để React Query có thể bắt và chuyển sang trạng thái isError
      throw new Error("Failed to fetch servers");
    }
  };

  const {
    data: servers,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ["servers"],
    queryFn: fetchServers,
    enabled: isSignedIn, // Chỉ thực hiện truy vấn nếu người dùng đã đăng nhập
  });

  if (isLoading) {
    return <ServerSkeleton />;
  }

  if (isError) {
    return (
      <div className="p-3 text-center text-xs text-zinc-500">
        Could not load servers.
      </div>
    );
  }

  return (
    <>
      {servers?.map((server) => (
        <div key={server.id} className="mb-4">
          <NavigationItem
            id={server.id}
            name={server.name}
            imageUrl={server.imageUrl}
          />
        </div>
      ))}
    </>
  );
};
