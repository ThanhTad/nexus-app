"use client";

import { Skeleton } from "@/components/ui/skeleton";

export const ServerSidebarSkeleton = () => {
  return (
    <div className="flex h-full w-full flex-col bg-[#f2f3f5] text-primary dark:bg-[var(--nexus-sidebar)]">
      {/* Skeleton for ServerHeader */}
      <div className="flex h-12 w-full items-center border-b border-zinc-300/70 px-3 dark:border-white/10">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="ml-auto h-5 w-5" />
      </div>

      <div className="mt-4 flex-1 space-y-5 px-3">
        {/* Skeleton for a section (e.g., Text Channels) */}
        <div>
          <Skeleton className="mb-2 h-4 w-24" />
          <div className="space-y-2">
            <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-3/4" />
            </div>
            <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          </div>
        </div>

        {/* Skeleton for another section (e.g., Voice Channels) */}
        <div>
          <Skeleton className="mb-2 h-4 w-24" />
          <div className="space-y-2">
            <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
