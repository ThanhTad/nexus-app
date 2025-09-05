"use client";

import { Skeleton } from "@/components/ui/skeleton";

export const ServerSidebarSkeleton = () => {
  return (
    <div className="flex flex-col h-full text-primary w-full dark:bg-[#2B2D31] bg-[#F2F3F5]">
      {/* Skeleton for ServerHeader */}
      <div className="h-12 w-full px-3 flex items-center border-neutral-200 dark:border-neutral-800 border-b-2">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-5 w-5 ml-auto" />
      </div>

      <div className="flex-1 px-3 mt-4 space-y-4">
        {/* Skeleton for a section (e.g., Text Channels) */}
        <div>
          <Skeleton className="h-4 w-24 mb-2" />
          <div className="space-y-2">
            <div className="flex items-center gap-x-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-3/4" />
            </div>
            <div className="flex items-center gap-x-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-1/2" />
            </div>
          </div>
        </div>

        {/* Skeleton for another section (e.g., Voice Channels) */}
        <div>
          <Skeleton className="h-4 w-24 mb-2" />
          <div className="space-y-2">
            <div className="flex items-center gap-x-2">
              <Skeleton className="h-5 w-5" />
              <Skeleton className="h-5 w-3/4" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
