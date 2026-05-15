"use client";

import { Plus } from "lucide-react";
import { useModalStore } from "@/hooks/use-modal-store";
import { ActionTooltip } from "@/components/action-tooltip";

export const NavigationAction = () => {
  const { onOpen } = useModalStore();

  return (
    <div>
      <ActionTooltip side="right" align="center" label="Add a server">
        <button
          type="button"
          onClick={() => onOpen("createServer")}
          className="group flex items-center nexus-focus-ring"
          aria-label="Add a server"
        >
          <div className="mx-3 flex h-[48px] w-[48px] items-center justify-center overflow-hidden rounded-[24px] bg-white text-emerald-600 shadow-sm transition-all duration-200 group-hover:rounded-[16px] group-hover:bg-emerald-500 group-hover:text-white dark:bg-[#313338] dark:text-emerald-400 dark:shadow-none">
            <Plus
              className="transition"
              size={25}
            />
          </div>
        </button>
      </ActionTooltip>
    </div>
  );
};
