import { FullServer, Server } from "@/types";
import { cache } from "react";
import { serverFetch } from "./fetcher";

/**
 * [SERVER] Lấy danh sách server của người dùng hiện tại.
 */
export const getMyServersSC = async (): Promise<Server[]> => {
  const data = await serverFetch<Server[]>("/api/servers", {
    // Revalidate (làm mới cache) mỗi 60 giây, hoặc dùng tag để làm mới chủ động
    next: { tags: ["my-servers"], revalidate: 60 },
  });
  return data || [];
};

/**
 * [SERVER] Lấy thông tin chi tiết đầy đủ của một server.
 */
export const getServerDetailsSC = cache(
  async (serverId: string): Promise<FullServer | null> => {
    return serverFetch<FullServer>(`/api/servers/${serverId}`, {
      next: { tags: [`server-${serverId}`] },
    });
  },
);
