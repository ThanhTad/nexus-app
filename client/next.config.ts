import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "img.clerk.com", // Cho phép ảnh đại diện từ Clerk
        port: "",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "utfs.io", // Cho phép ảnh đã upload từ UploadThing
        port: "",
        pathname: "/**",
      },
    ],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:3000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
