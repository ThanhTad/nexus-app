"use client";

import { useSocket } from "@/components/providers/socket-provider";
import { cn } from "@/lib/utils";

export const SocketIndicator = () => {
  const { isConnected } = useSocket();

  return (
    <div
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold uppercase tracking-wide",
        isConnected
          ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          : "border-amber-500/20 bg-amber-500/10 text-amber-600 dark:text-amber-400",
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          isConnected ? "bg-emerald-500" : "bg-amber-500",
        )}
      />
      {isConnected ? "Live" : "Connecting"}
    </div>
  );
};
