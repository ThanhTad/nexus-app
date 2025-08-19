import React from "react";

// Bạn có thể thêm logo hoặc các yếu tố branding khác ở đây
const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="h-full flex items-center justify-center bg-gray-100 dark:bg-gray-900">
      {/* Đây có thể là một Card component để bao bọc form cho đẹp hơn */}
      <div className="bg-white dark:bg-black p-8 rounded-lg shadow-md">
        {/*
          <div className="text-center mb-6">
            <img src="/logo.svg" alt="Nexus Logo" className="h-12 w-auto mx-auto" />
          </div>
        */}
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
