// e:\nexus-app\client\src\app\(main)\(routes)\servers\[serverId]\error.tsx
"use client";

import { Button } from "@/components/ui/button";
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
    <div className="h-full flex flex-col items-center justify-center text-center p-4">
      <h2 className="text-2xl font-bold mb-2">Something went wrong!</h2>
      <p className="text-zinc-500 mb-4">
        We couldn&apos;t load the server details. Please try again later.
      </p>
      <Button
        onClick={
          // Cố gắng render lại segment này
          () => reset()
        }
      >
        Try again
      </Button>
    </div>
  );
}
