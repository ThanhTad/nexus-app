"use client";

import { createContext, useContext } from "react";
import { Member } from "@/types"; // Đảm bảo Member được import từ types.ts của bạn

type MemberContextType = {
  member: Member; // <-- Bỏ `| null` ở đây
};

// Giá trị mặc định vẫn có thể là null, nhưng ta sẽ xử lý trong hook
const MemberContext = createContext<MemberContextType | null>(null);

// Nâng cấp hook
export const useCurrentMember = () => {
  const context = useContext(MemberContext);

  // Nếu context là null, nghĩa là hook này đang được gọi ở một nơi
  // không được bọc bởi MemberProvider. Đây là một lỗi của lập trình viên.
  if (!context) {
    throw new Error("useCurrentMember must be used within a MemberProvider");
  }

  // Bây giờ, hook này luôn trả về một object có `member` hợp lệ.
  return context;
};

// Provider không thay đổi
export const MemberProvider = ({
  children,
  member,
}: {
  children: React.ReactNode;
  member: Member;
}) => {
  return (
    <MemberContext.Provider value={{ member }}>
      {children}
    </MemberContext.Provider>
  );
};
