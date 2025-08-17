// client/src/app/(main)/dashboard/page.tsx
"use client";

import { useUser, useClerk } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import Image from "next/image"; // 1. Import component <Image />

// Một component nhỏ để hiển thị màn hình tải cho đẹp hơn
const LoadingSpinner = () => (
  <div className="flex items-center justify-center h-screen">
    <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-blue-500"></div>
  </div>
);

export default function DashboardPage() {
  const { isSignedIn, user, isLoaded } = useUser();
  const { signOut } = useClerk();
  const router = useRouter();

  // 2. Hiển thị trạng thái đang tải chuyên nghiệp hơn
  // isLoaded là cờ của Clerk để cho biết đã lấy xong thông tin user chưa.
  if (!isLoaded) {
    return <LoadingSpinner />;
  }

  // Mặc dù middleware đã bảo vệ, việc kiểm tra này vẫn tốt cho các trường hợp biên.
  if (!isSignedIn) {
    // Có thể redirect hoặc hiển thị thông báo
    // router.push('/sign-in'); // Hoặc
    return (
      <div className="flex items-center justify-center h-screen">
        <p>Chuyển hướng đến trang đăng nhập...</p>
      </div>
    );
  }

  // Nếu đã đăng nhập thành công, hiển thị nội dung chính
  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-50 dark:bg-gray-900 p-4">
      <div className="w-full max-w-md p-8 space-y-6 bg-white dark:bg-gray-800 rounded-xl shadow-lg">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Chào mừng trở lại!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Đây là trang dashboard được bảo vệ của bạn.
          </p>
        </div>

        <div className="flex flex-col items-center space-y-4">
          {/* 3. Sử dụng component <Image /> đã được tối ưu */}
          {user?.imageUrl && (
            <Image
              src={user.imageUrl}
              alt={`Avatar của ${user.fullName || "người dùng"}`}
              width={96} // Kích thước ảnh gốc sẽ được render (vd: 96x96 px)
              height={96}
              className="rounded-full border-4 border-blue-400 dark:border-blue-600 shadow-md"
              priority // Thêm 'priority' để báo Next.js ưu tiên tải ảnh này
            />
          )}
          <div className="text-center">
            <p className="text-xl font-semibold text-gray-800 dark:text-gray-200">
              {user?.fullName}
            </p>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {user?.primaryEmailAddress?.emailAddress}
            </p>
          </div>
        </div>

        <button
          onClick={() => signOut(() => router.push("/sign-in"))}
          className="w-full px-4 py-2 text-lg font-semibold text-white bg-red-500 rounded-md hover:bg-red-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 transition-all duration-200"
        >
          Đăng xuất
        </button>
      </div>
    </div>
  );
}
