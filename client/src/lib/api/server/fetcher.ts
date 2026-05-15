import { auth } from "@clerk/nextjs/server";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

/**
 * Hàm gọi API dùng riêng cho Server Components.
 * Tự động gắn Token và Base URL.
 * Tận dụng native fetch của Next.js để Caching.
 */
export async function serverFetch<T>(
  endpoint: string,
  options?: RequestInit,
): Promise<T | null> {
  const { getToken } = await auth();
  const token = await getToken();

  if (!token) return null;

  try {
    const res = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...options?.headers,
      },
    });

    if (!res.ok) {
      if (res.status === 404) return null; // Không tìm thấy (ví dụ: channel bị xóa)
      console.error(
        `[SERVER_FETCH_ERROR] ${res.status} ${res.statusText} at ${endpoint}`,
      );
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error(`[SERVER_FETCH_EXCEPTION] at ${endpoint}`, error);
    return null;
  }
}
