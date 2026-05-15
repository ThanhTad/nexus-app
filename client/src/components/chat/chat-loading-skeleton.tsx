import { Skeleton } from "@/components/ui/skeleton";

export const ChatHeaderSkeleton = () => {
  return (
    <div className="flex h-12 items-center border-b border-zinc-300/70 px-3 dark:border-white/10">
      {/* Skeleton cho MobileToggle và Tên kênh */}
      <Skeleton className="h-8 w-8 rounded-md md:hidden" />
      <Skeleton className="ml-2 h-7 w-7 rounded-md" />
      <Skeleton className="ml-2 h-5 w-32" />

      {/* Skeleton cho các nút bên phải */}
      <div className="ml-auto flex items-center gap-x-1.5">
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-8 w-8 rounded-md" />
        <Skeleton className="h-7 w-16 rounded-full" />
      </div>
    </div>
  );
};

export const ChatInputSkeleton = () => {
  return (
    <div className="px-4 pb-4 pt-2">
      <Skeleton className="h-12 w-full rounded-lg" />
    </div>
  );
};

export const ChatMessagesSkeleton = () => {
  return (
    <div className="flex-1 space-y-5 p-4">
      {Array.from({ length: 6 }).map((_, index) => (
        <div key={index} className="flex gap-3">
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="h-4 w-4/5" />
            {index % 2 === 0 && <Skeleton className="h-4 w-2/5" />}
          </div>
        </div>
      ))}
    </div>
  );
};
