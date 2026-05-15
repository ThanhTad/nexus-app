import React from "react";

// Bạn có thể thêm logo hoặc các yếu tố branding khác ở đây
const AuthLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex h-full items-center justify-center bg-[#202225] p-4">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111214] p-4 shadow-2xl">
        <div className="mb-5 rounded-2xl bg-[var(--nexus-main)] p-5 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-lg font-bold text-white">
            N
          </div>
          <p className="text-sm font-semibold text-white">Welcome to Nexus</p>
          <p className="mt-1 text-xs text-zinc-400">Sign in to continue to your workspace.</p>
        </div>
        {children}
      </div>
    </div>
  );
};

export default AuthLayout;
