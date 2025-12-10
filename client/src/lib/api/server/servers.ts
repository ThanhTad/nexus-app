// =======================================================================
// SERVER-SIDE API CALLS (Dành cho Server Components)
// =======================================================================

import { serverApi } from "@/lib/axios";
import { FullServer, Server } from "@/types";
import { auth } from "@clerk/nextjs/server";
import axios from "axios";
import { cache } from "react";

/**
 * [SERVER] Lấy danh sách server của người dùng hiện tại.
 * Tự động lấy token và gọi API.
 */
export const getMyServersSC = async (): Promise<Server[]> => {
  const { getToken } = await auth();
  const token = await getToken();

  const response = await serverApi.get<Server[]>("/api/servers", {
    headers: { Authorization: `Bearer ${token}` },
  });
  return response.data;
};

/**
 * [SERVER] Lấy thông tin chi tiết đầy đủ của một server.
 * Tự động lấy token và gọi API.
 */
export const getServerDetailsSC = cache(
  async (serverId: string): Promise<FullServer | null> => {
    const { getToken } = await auth();
    const token = await getToken();

    try {
      const response = await serverApi.get<FullServer>(
        `/api/servers/${serverId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }
);
