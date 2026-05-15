// e:\nexus-app\client\src\app\(main)\(routes)\servers\[serverId]\error.tsx
"use client";

import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";
import { useEffect } from "react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Ghi lại lỗi vào một service reporting (ví dụ: Sentry)
    console.error(error);
  }, [error]);

  return (
    <div className="flex h-full items-center justify-center bg-white p-4 text-center dark:bg-[var(--nexus-main)]">
      <div className="max-w-md rounded-2xl border border-zinc-200 bg-zinc-100/70 p-6 shadow-sm dark:border-white/10 dark:bg-[#232428]">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
          <AlertTriangle className="h-6 w-6" />
        </div>
        <h2 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-100">Something went wrong</h2>
        <p className="mb-4 text-sm leading-6 text-zinc-500 dark:text-zinc-400">
          We couldn&apos;t load the server details. Please try again later.
        </p>
        <Button onClick={() => reset()} className="bg-indigo-600 text-white hover:bg-indigo-500">
          Try again
        </Button>
      </div>
    </div>
  );
}
