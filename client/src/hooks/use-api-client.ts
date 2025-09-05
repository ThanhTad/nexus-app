"use client";

import { useAuth } from "@clerk/nextjs";
import axios, { AxiosInstance } from "axios";
import { useMemo } from "react"; // <-- Import useMemo

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

// 1. Tạo một instance Axios duy nhất ở bên ngoài hook.
// Đây sẽ là "singleton" instance cho toàn bộ ứng dụng client-side.
const axiosInstance = axios.create({
  baseURL: API_URL,
});

/**
 * [CLIENT-SIDE HOOK]
 * Hook này trả về một instance Axios client-side duy nhất
 * và đảm bảo interceptor để thêm token chỉ được gắn một lần.
 */
export const useApiClient = (): AxiosInstance => {
  const { getToken } = useAuth();

  // 2. Sử dụng useMemo để chỉ chạy logic này một lần duy nhất
  // khi component được mount lần đầu (hoặc khi getToken thay đổi, điều này hiếm khi xảy ra).
  useMemo(() => {
    // 3. Gắn interceptor vào instance chung
    const requestInterceptor = axiosInstance.interceptors.request.use(
      async (config) => {
        // Lấy token ngay trước khi request được gửi đi
        const token = await getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );

    // 4. (Optional but good practice) Cleanup function
    // Mặc dù không hoàn toàn cần thiết vì instance là singleton,
    // nhưng đây là cách làm sạch sẽ để gỡ bỏ interceptor nếu hook bị unmount.
    // Tuy nhiên, trong thực tế, hook này sẽ tồn tại suốt vòng đời ứng dụng.
    return () => {
      axiosInstance.interceptors.request.eject(requestInterceptor);
    };
  }, [getToken]); // Dependency array đảm bảo logic chỉ chạy khi cần

  // 5. Luôn trả về cùng một instance đã được cấu hình
  return axiosInstance;
};
