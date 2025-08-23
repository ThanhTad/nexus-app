// client/src/lib/api/api-client.ts
import axios from "axios";
import { getAuthToken } from "@/lib/get-auth-token";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

// Tạo một axios instance
const apiClient = axios.create({
  baseURL: API_URL,
});

// Sử dụng Interceptor để tự động thêm token vào mỗi request
apiClient.interceptors.request.use(
  async (config) => {
    // Chỉ chạy ở phía server hoặc khi có thể lấy token
    if (typeof window === "undefined") {
      try {
        const token = await getAuthToken();
        if (token) {
          config.headers["Authorization"] = `Bearer ${token}`;
        }
      } catch (error) {
        console.error(
          "Could not get auth token for server-side request",
          error
        );
      }
    }
    // Logic cho client-side (nếu cần, nhưng Clerk thường xử lý tự động)
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

export default apiClient;
