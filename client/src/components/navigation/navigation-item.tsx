"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { ActionTooltip } from "@/components/action-tooltip";

interface NavigationItemProps {
  id: string;
  imageUrl: string;
  name: string;
}

export const NavigationItem = ({ id, imageUrl, name }: NavigationItemProps) => {
  const params = useParams();
  const router = useRouter();

  const isActive = params?.serverId === id;

  const onClick = () => {
    if (isActive) return;
    router.push(`/servers/${id}`);
  };

  return (
    <ActionTooltip side="right" align="center" label={name}>
      <button
        type="button"
        onClick={onClick}
        aria-label={`Open ${name}`}
        className="group relative flex items-center nexus-focus-ring"
      >
        {/* Thanh chỉ báo active ở bên trái */}
        <div
          className={cn(
            "absolute left-0 w-[4px] rounded-r-full bg-zinc-900 transition-all dark:bg-white",
            !isActive && "group-hover:h-[20px]",
            isActive ? "h-[36px]" : "h-[8px]"
          )}
        />
        {/* Icon server */}
        <div
          className={cn(
            "relative mx-3 flex h-[48px] w-[48px] overflow-hidden rounded-[24px] bg-zinc-200 shadow-sm ring-1 ring-black/5 transition-all duration-200 group-hover:rounded-[16px] dark:bg-[#313338] dark:ring-white/5",
            isActive && "rounded-[16px] ring-2 ring-[var(--nexus-brand)]"
          )}
        >
          <Image fill src={imageUrl} alt={name} className="object-cover" />
        </div>
      </button>
    </ActionTooltip>
  );
};
