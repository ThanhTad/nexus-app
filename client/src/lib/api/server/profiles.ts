// client/src/lib/api/profiles.ts
import { auth } from "@clerk/nextjs/server";
import { Profile } from "@/types";
import { serverApi } from "@/lib/axios";

// =======================================================================
// SERVER-SIDE API CALLS
// =======================================================================

/**
 * [SERVER] Lấy thông tin profile của người dùng hiện tại.
 */
export const getMyProfileSC = async (): Promise<Profile | null> => {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) {
    return null; // Không có token, không thể gọi API
  }

  try {
    const response = await serverApi.get<Profile>("/api/users/me", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  } catch (error) {
    console.error("Failed to fetch current profile:", error);
    return null;
  }
};
