// client/src/middleware.ts
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// 1. Định nghĩa các route CÔNG KHAI (ai cũng có thể truy cập)
const isPublicRoute = createRouteMatcher([
  "/", // Trang chủ
  "/sign-in(.*)", // Trang đăng nhập và các trang con của nó
  "/sign-up(.*)", // Trang đăng ký và các trang con của nó
  "/api/webhook(.*)", // Tất cả các API webhook
  "/api/uploadthing(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  // 2. Nếu route KHÔNG phải là route công khai, thì bảo vệ nó.
  // Dấu chấm than (!) ở đầu `isPublicRoute(req)` là chìa khóa.
  if (!isPublicRoute(req)) {
    await auth.protect();
  }
});

// 3. Sử dụng matcher được đề xuất trong tài liệu
// Matcher này có thể vẫn gây ra lỗi 404 cho các file internal.
// Nếu vẫn lỗi, chúng ta sẽ sửa lại nó.
export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
