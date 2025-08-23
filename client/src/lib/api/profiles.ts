// client/src/lib/api/profiles.ts
import apiClient from "./api-client";
import { Profile } from "@/types";

/**
 * Gọi API GET /users/me để lấy thông tin profile của người dùng hiện tại.
 * @returns {Promise<Profile | null>} - Profile object nếu thành công, null nếu có lỗi 401/404.
 */
export const getMyProfile = async (): Promise<Profile | null> => {
  try {
    const response = await apiClient.get<Profile>("/users/me");
    return response.data;
  } catch (error) {
    // Nếu API trả về lỗi (ví dụ: 401 Unauthorized, 404 Not Found),
    // chúng ta sẽ coi như không có profile và trả về null.
    console.error("Failed to fetch current profile:", error);
    return null;
  }
};
