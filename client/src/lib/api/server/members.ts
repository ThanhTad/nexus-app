import { MemberWithProfile } from "@/types";
import { cache } from "react";
import { serverFetch } from "./fetcher";

/**
 * [SERVER] Lấy thông tin thành viên của người dùng hiện tại trong một server.
 */
export const getMyMemberInfoSC = cache(
  async (serverId: string): Promise<MemberWithProfile | null> => {
    return serverFetch<MemberWithProfile>(
      `/api/servers/${serverId}/members/me`,
      {
        next: { tags: [`member-${serverId}`] },
      },
    );
  },
);
