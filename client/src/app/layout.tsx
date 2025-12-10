// client/src/app/layout.tsx

import type { Metadata } from "next";
import { Open_Sans } from "next/font/google";
import "./globals.css";

// Providers
import { ClerkProvider } from "@clerk/nextjs";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ModalProvider } from "@/components/providers/modal-provider";
import { QueryProvider } from "@/components/providers/query-provider";

import { cn } from "@/lib/utils";
import { SocketProvider } from "@/components/providers/socket-provider";
import { PresenceProvider } from "@/components/providers/presence-provider";
import { WebRTCProvider } from "@/components/providers/webrtc-provider";
import { WebRTCErrorNotice } from "@/components/webrtc-error-notice";
import { Toaster } from "sonner";

// Cấu hình font chữ (ví dụ: Open Sans)
const font = Open_Sans({ subsets: ["latin"] });

// Metadata cho SEO
export const metadata: Metadata = {
  title: "Nexus - Your Community Platform",
  description: "A next-generation communication platform for communities.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // Bọc toàn bộ ứng dụng trong ClerkProvider để xử lý xác thực
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning className="h-full">
        <body
          className={cn(
            font.className,
            "bg-white dark:bg-[#313338] h-full" // Set màu nền mặc định
          )}
        >
          {/* ThemeProvider quản lý giao diện Sáng/Tối */}
          <ThemeProvider
            attribute="class"
            defaultTheme="dark" // Có thể đặt mặc định là 'dark'
            enableSystem
            storageKey="nexus-theme" // Key để lưu theme trong localStorage
          >
            <SocketProvider>
              {/* QueryProvider cho React Query (TanStack Query) */}
              <PresenceProvider>
                <WebRTCProvider>
                  <QueryProvider>
                    {/* ModalProvider đảm bảo modal chỉ render ở phía client */}
                    <ModalProvider />

                    {/* Nội dung chính của các trang sẽ được render ở đây */}
                    {children}
                    <WebRTCErrorNotice />
                    <Toaster richColors position="top-right" />
                  </QueryProvider>
                </WebRTCProvider>
              </PresenceProvider>
            </SocketProvider>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
