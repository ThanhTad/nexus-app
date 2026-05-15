// client/src/components/navigation/navigation-sidebar.tsx
"use client";

import { Separator } from "@/components/ui/separator";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ModeToggle } from "@/components/mode-toggle";

import { NavigationAction } from "./navigation-action";
import { NavigationHome } from "./navigation-home";
import { NavigationServerList } from "./navigation-server-list";

export const NavigationSidebar = () => {
  return (
    <div className="flex h-full w-full flex-col items-center gap-y-3 bg-[#e3e5e8] py-3 text-primary shadow-[inset_-1px_0_0_rgb(0_0_0/0.06)] dark:bg-[var(--nexus-rail)] dark:shadow-[inset_-1px_0_0_rgb(255_255_255/0.04)]">
      <div className="flex w-full flex-col items-center gap-y-3">
        <NavigationHome />
        <Separator className="h-[2px] w-8 rounded-full bg-zinc-300 dark:bg-white/10" />
        <NavigationAction />
        <Separator className="h-[2px] w-8 rounded-full bg-zinc-300 dark:bg-white/10" />
      </div>
      <ScrollArea className="w-full flex-1">
        <NavigationServerList />
      </ScrollArea>
      <div className="mt-auto flex flex-col items-center gap-y-4 pb-2">
        <ModeToggle />
      </div>
    </div>
  );
};
