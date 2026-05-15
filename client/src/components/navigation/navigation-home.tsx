"use client";

import { MessageCircle } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

import { ActionTooltip } from "@/components/action-tooltip";
import { cn } from "@/lib/utils";

export const NavigationHome = () => {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = pathname === "/servers/me" || pathname.startsWith("/servers/me/");

  const onClick = () => {
    if (isActive) return;
    router.push("/servers/me");
  };

  return (
    <ActionTooltip side="right" align="center" label="Direct Messages">
      <button
        type="button"
        onClick={onClick}
        aria-label="Go to direct messages"
        className="group relative flex items-center nexus-focus-ring"
      >
        <div
          className={cn(
            "absolute left-0 w-[4px] rounded-r-full bg-zinc-900 transition-all dark:bg-white",
            !isActive && "group-hover:h-[20px]",
            isActive ? "h-[36px]" : "h-[8px]",
          )}
        />
        <div
          className={cn(
            "mx-3 flex h-[48px] w-[48px] items-center justify-center rounded-[24px] bg-white text-zinc-600 shadow-sm transition-all duration-200 group-hover:rounded-[16px] group-hover:bg-[var(--nexus-brand)] group-hover:text-white dark:bg-[#313338] dark:text-zinc-200 dark:shadow-none",
            isActive && "rounded-[16px] bg-[var(--nexus-brand)] text-white dark:bg-[var(--nexus-brand)]",
          )}
        >
          <MessageCircle className="h-6 w-6" />
        </div>
      </button>
    </ActionTooltip>
  );
};
