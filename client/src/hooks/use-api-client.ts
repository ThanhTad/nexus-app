"use client";

import { useAuth } from "@clerk/nextjs";
import axios, { AxiosInstance } from "axios";
import { useEffect } from "react";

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

  // 2. Sử dụng useEffect để đăng ký side effect (gắn interceptor)
  // và dọn dẹp khi unmount.
  useEffect(() => {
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

    // 4. Cleanup function
    // Rất quan trọng để tránh memory leak (cộng dồn interceptor mỗi khi component re-render)
    return () => {
      axiosInstance.interceptors.request.eject(requestInterceptor);
    };
  }, [getToken]); // Dependency array đảm bảo logic chỉ chạy khi cần

  // 5. Luôn trả về cùng một instance đã được cấu hình
  return axiosInstance;
};
