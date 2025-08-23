// client/src/lib/current-profile.ts

import { getMyProfile } from "./api/profiles"; // <-- Import hàm gọi API

/**
 * Hàm helper phía server để lấy profile đầy đủ từ backend NestJS.
 * Nó đóng vai trò là một facade, che giấu việc gọi API bên trong.
 * @returns {Promise<Profile | null>}
 */
export const currentProfile = async () => {
  // Thay vì gọi auth() và db, bây giờ nó chỉ cần gọi hàm API client.
  // Việc xác thực sẽ được API endpoint /users/me và AuthGuard xử lý.
  const profile = await getMyProfile();

  return profile;
};
