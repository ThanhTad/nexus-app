import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { usePresence } from "./providers/presence-provider";

interface UserAvatarProps {
  src?: string;
  className?: string;
  userId?: string;
  fallback?: string; // ví dụ: ký tự đầu tên user
}

export const UserAvatar = ({
  src,
  className,
  userId,
  fallback,
}: UserAvatarProps) => {
  const { onlineUserIds } = usePresence();
  const isOnline = userId ? onlineUserIds.has(userId) : false;

  return (
    <div className="relative">
      <Avatar
        className={cn(
          "h-7 w-7 md:h-10 md:w-10 rounded-full ring-1 ring-zinc-200 dark:ring-zinc-800 shadow-sm",
          className
        )}
      >
        <AvatarImage src={src} alt="User avatar" />
        <AvatarFallback className="text-xs md:text-sm bg-zinc-100 dark:bg-zinc-700 text-zinc-600 dark:text-zinc-300">
          {fallback}
        </AvatarFallback>
      </Avatar>

      {isOnline && (
        <span
          className={cn(
            "absolute bottom-0 right-0 block h-1.5 w-1.5 md:h-2 md:w-2 rounded-full",
            "bg-emerald-500 ring-2 ring-white dark:ring-zinc-900 shadow-sm"
          )}
        />
      )}
    </div>
  );
};
