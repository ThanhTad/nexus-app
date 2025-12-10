// e:\nexus-app\client\src\components\member\member-sidebar-skeleton.tsx
import { Skeleton } from "@/components/ui/skeleton";

export const MemberSidebarSkeleton = () => {
  return (
    <div className="flex flex-col h-full text-primary w-full dark:bg-[#2B2D31] bg-[#F2F3F5] p-3">
      {/* Skeleton for Header */}
      <Skeleton className="h-6 w-32 mb-4" />

      {/* Skeleton for a member group */}
      <div className="mb-4">
        <Skeleton className="h-4 w-20 mb-2" />
        <div className="space-y-2">
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      </div>

      {/* Skeleton for another member group */}
      <div>
        <Skeleton className="h-4 w-24 mb-2" />
        <div className="space-y-2">
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
          <div className="flex items-center gap-x-2">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
};
