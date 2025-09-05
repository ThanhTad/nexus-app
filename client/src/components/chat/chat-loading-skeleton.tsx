import { Skeleton } from "@/components/ui/skeleton";

export const ChatHeaderSkeleton = () => {
  return (
    <div className="px-3 flex items-center h-12 border-neutral-200 dark:border-neutral-800 border-b-2">
      {/* Skeleton cho MobileToggle và Tên kênh */}
      <Skeleton className="h-8 w-8 rounded-md md:hidden" />
      <Skeleton className="h-6 w-32 ml-2" />

      {/* Skeleton cho các nút bên phải */}
      <div className="ml-auto flex items-center gap-x-2">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-md" />
      </div>
    </div>
  );
};

export const ChatInputSkeleton = () => {
  return (
    <div className="p-4 pb-6">
      <Skeleton className="h-10 w-full rounded-lg" />
    </div>
  );
};

export const ChatMessagesSkeleton = () => {
  return (
    <div className="flex-1 p-4">
      <Skeleton className="h-10 w-3/4 mb-4" />
      <Skeleton className="h-10 w-1/2 mb-4" />
      <Skeleton className="h-10 w-5/6" />
    </div>
  );
};
