// client/src/app/page.tsx

import { Button } from "@/components/ui/button";
import { Medal } from "lucide-react";
import Link from "next/link";
import { Poppins } from "next/font/google";

import { cn } from "@/lib/utils";
import { SignedIn, SignedOut } from "@clerk/nextjs";

// Sử dụng một font chữ khác cho Landing Page để tạo điểm nhấn
const headingFont = Poppins({
  subsets: ["latin"],
  weight: ["400", "600"],
});

const LandingPage = () => {
  return (
    // Sử dụng Flexbox để căn giữa nội dung theo cả chiều dọc và ngang
    <div className="flex items-center justify-center flex-col min-h-full bg-slate-100 dark:bg-slate-900">
      <div
        className={cn(
          "flex items-center justify-center flex-col",
          headingFont.className
        )}
      >
        {/* Phần "Huy hiệu" */}
        <div className="mb-4 flex items-center border shadow-sm p-4 bg-amber-100 text-amber-700 rounded-full uppercase">
          <Medal className="h-6 w-6 mr-2" />
          No. 1 Community Platform
        </div>

        {/* Tiêu đề chính */}
        <h1 className="text-3xl md:text-6xl text-center text-neutral-800 dark:text-neutral-200 mb-6">
          Nexus helps teams move
        </h1>

        {/* Tiêu đề phụ với màu gradient */}
        <div className="text-3xl md:text-6xl bg-gradient-to-r from-fuchsia-600 to-pink-600 text-white px-4 p-2 rounded-md pb-4 w-fit">
          work forward.
        </div>
      </div>

      {/* Mô tả ngắn */}
      <div className="text-sm md:text-xl text-neutral-400 mt-4 max-w-xs md:max-w-2xl text-center mx-auto">
        Collaborate, manage projects, and reach new productivity peaks. From
        high rises to the home office, the way your team works is unique -
        accomplish it all with Nexus.
      </div>

      {/* Nút Kêu gọi Hành động (Call to Action) */}
      <div className="mt-6">
        {/* Hiển thị cho người dùng CHƯA đăng nhập */}
        <SignedOut>
          <Link href="/sign-up">
            <Button size="lg">Get Nexus for free</Button>
          </Link>
        </SignedOut>

        {/* Hiển thị cho người dùng ĐÃ đăng nhập */}
        <SignedIn>
          <Link href="/servers/@me">
            <Button size="lg">Open Nexus</Button>
          </Link>
        </SignedIn>
      </div>
    </div>
  );
};

export default LandingPage;
