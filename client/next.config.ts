import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.clerk.com", // Cho phép ảnh từ domain này
      },
      // Thêm các hostname khác nếu bạn có ảnh từ các nguồn khác
    ],
  },
};

export default nextConfig;
