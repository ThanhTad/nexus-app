// client/src/lib/api/servers.ts
import apiClient from "./api-client";
import { FullServer, Server } from "@/types";

// GET /api/servers
// Lấy danh sách server của người dùng hiện tại
export const getMyServers = async (): Promise<Server[]> => {
  const response = await apiClient.get<Server[]>("/servers");
  return response.data;
};

// GET /api/servers/:serverId
// Lấy thông tin chi tiết của một server
export const getServerDetails = async (
  serverId: string
): Promise<FullServer | null> => {
  // <-- Sửa kiểu trả về
  try {
    // API trả về kiểu FullServer
    const response = await apiClient.get<FullServer>(`/servers/${serverId}`);
    return response.data;
  } catch (error) {
    console.error(`Failed to fetch details for server ${serverId}:`, error);
    return null;
  }
};
// POST /api/servers
// Tạo một server mới
export const createServer = async (data: {
  name: string;
  imageUrl: string;
}): Promise<Server> => {
  const response = await apiClient.post<Server>("/servers", data);
  return response.data;
};

// PATCH /api/servers/:serverId/invite-code
// Tạo invite code mới
export const refreshInviteCode = async (serverId: string): Promise<Server> => {
  const response = await apiClient.patch<Server>(
    `/servers/${serverId}/invite-code`
  );
  return response.data;
};

// POST /api/servers/join/:inviteCode
// Tham gia một server
export const joinServer = async (inviteCode: string): Promise<Server> => {
  const response = await apiClient.post<Server>(`/servers/join/${inviteCode}`);
  return response.data;
};
