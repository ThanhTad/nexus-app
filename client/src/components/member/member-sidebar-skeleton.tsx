// e:\nexus-app\client\src\components\member\member-sidebar-skeleton.tsx
import { Skeleton } from "@/components/ui/skeleton";

export const MemberSidebarSkeleton = () => {
  return (
    <div className="flex h-full w-full flex-col bg-[#f2f3f5] p-3 text-primary dark:bg-[var(--nexus-sidebar)]">
      {/* Skeleton for Header */}
      <Skeleton className="mb-4 h-6 w-32" />

      {/* Skeleton for a member group */}
      <div className="mb-4">
        <Skeleton className="mb-2 h-4 w-20" />
        <div className="space-y-2">
          <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
          <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      </div>

      {/* Skeleton for another member group */}
      <div>
        <Skeleton className="mb-2 h-4 w-24" />
        <div className="space-y-2">
          <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-3/4" />
          </div>
          <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-2/3" />
          </div>
          <div className="flex items-center gap-x-2 rounded-md px-2 py-1.5">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-5 w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
};
