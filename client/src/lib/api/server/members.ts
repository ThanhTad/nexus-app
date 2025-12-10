// client/src/lib/api/members.ts
import { auth } from "@clerk/nextjs/server";
import { serverApi } from "@/lib/axios";
import { MemberWithProfile } from "@/types";
import { cache } from "react";
// =======================================================================
// SERVER-SIDE API CALLS
// =======================================================================

/**
 * [SERVER] Lấy thông tin thành viên của người dùng hiện tại trong một server.
 */
export const getMyMemberInfoSC = cache(
  async (serverId: string): Promise<MemberWithProfile | null> => {
    const { getToken } = await auth();
    const token = await getToken();

    try {
      const response = await serverApi.get<MemberWithProfile>(
        `/api/servers/${serverId}/members/me`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      return response.data;
    } catch (error) {
      if (error instanceof Error) {
        return null;
      }
      throw error;
    }
  }
);
