// client/src/components/loaders/server-skeleton.tsx
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  count?: number;
};

/**
 * Skeleton Loader cho danh sách server trong sidebar.
 * Mặc định hiển thị 3 hình tròn nhấp nháy.
 */
export const ServerSkeleton = ({ count = 3 }: Props) => {
  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex items-center mx-3">
          <Skeleton className="h-12 w-12 rounded-full" />
        </div>
      ))}
    </div>
  );
};
