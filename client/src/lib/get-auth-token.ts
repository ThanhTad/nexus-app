// client/src/lib/get-auth-token.ts

import { auth } from "@clerk/nextjs/server";

/**
 * Một hàm helper phía server để lấy JWT token của người dùng hiện tại từ Clerk.
 * Hàm này CHỈ hoạt động trong môi trường server (Server Components, API Routes, Route Handlers).
 * @returns {Promise<string | null>} - JWT token nếu người dùng đã đăng nhập, hoặc null nếu không.
 */
export const getAuthToken = async (): Promise<string | null> => {
  // auth() trả về một đối tượng chứa thông tin phiên đăng nhập (session).
  // getToken() là một phương thức trên đối tượng đó để lấy JWT token.
  // Nó sẽ tự động xử lý việc refresh token nếu cần.
  return (await (await auth()).getToken()) || null;
};
