// =======================================================================
// CLIENT-SIDE API CALLS
// =======================================================================

import { MemberRole, Server } from "@/types";
import { AxiosInstance } from "axios";

/**
 * [CLIENT] Tạo một server mới.
 */
export const createServer = async (
  apiClient: AxiosInstance,
  data: { name: string; imageUrl: string },
): Promise<Server> => {
  const response = await apiClient.post<Server>("/api/servers", data);
  return response.data;
};

/**
 * [CLIENT] Tạo invite code mới.
 */
export const refreshInviteCode = async (
  apiClient: AxiosInstance,
  serverId: string,
): Promise<Server> => {
  const response = await apiClient.patch<Server>(
    `/api/servers/${serverId}/invite-code`,
  );
  return response.data;
};

/**
 * [CLIENT] Tham gia một server.
 */
export const joinServer = async (
  apiClient: AxiosInstance,
  inviteCode: string,
): Promise<Server> => {
  const response = await apiClient.post<Server>(
    `/api/servers/join/${inviteCode}`,
  );
  return response.data;
};

/**
 * [CLIENT] Lấy danh sách server của người dùng hiện tại.
 * Được thiết kế để dùng với `useApiClient` hook.
 */
export const getMyServers = async (
  apiClient: AxiosInstance,
): Promise<Server[]> => {
  const response = await apiClient.get<Server[]>("/api/servers");
  return response.data;
};

/**
 * [CLIENT] Thay đổi vai trò của một thành viên.
 * Gọi API: PATCH /api/servers/:serverId/members/:memberId?role=<ROLE>
 * @param apiClient - Axios instance đã được xác thực từ client.
 * @param serverId - ID của server.
 * @param memberId - ID của thành viên cần thay đổi vai trò.
 * @param role - Vai trò mới (GUEST hoặc MODERATOR).
 * @returns Server object đã được cập nhật.
 */
export const changeMemberRole = async (
  apiClient: AxiosInstance,
  serverId: string,
  memberId: string,
  role: MemberRole,
): Promise<Server> => {
  const url = `/api/servers/${serverId}/members/${memberId}?role=${role}`;

  const response = await apiClient.patch<Server>(url);

  return response.data;
};

/**
 * [CLIENT] Kick một thành viên ra khỏi server.
 * Gọi API: DELETE /api/servers/:serverId/members/:memberId
 * @param apiClient - Axios instance đã được xác thực từ client.
 * @param serverId - ID của server.
 * @param memberId - ID của thành viên cần kick.
 * @returns Server object đã được cập nhật (không còn thành viên bị kick).
 */
export const kickMember = async (
  apiClient: AxiosInstance,
  serverId: string,
  memberId: string,
): Promise<Server> => {
  const url = `/api/servers/${serverId}/members/${memberId}`;

  const response = await apiClient.delete<Server>(url);

  return response.data;
};

/**
 * [CLIENT] Cập nhật thông tin server.
 */
export const updateServer = async (
  apiClient: AxiosInstance,
  serverId: string,
  data: { name: string; imageUrl: string },
): Promise<Server> => {
  const response = await apiClient.patch<Server>(
    `/api/servers/${serverId}`,
    data,
  );
  return response.data;
};

/**
 * [CLIENT] Rời khỏi server.
 */
export const leaveServer = async (
  apiClient: AxiosInstance,
  serverId: string,
): Promise<Server> => {
  const response = await apiClient.patch<Server>(
    `/api/servers/${serverId}/leave`,
  );
  return response.data;
};

/**
 * [CLIENT] Xóa server.
 */
export const deleteServer = async (
  apiClient: AxiosInstance,
  serverId: string,
): Promise<Server> => {
  const response = await apiClient.delete<Server>(`/api/servers/${serverId}`);
  return response.data;
};
