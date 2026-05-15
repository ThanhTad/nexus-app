"use client";

import { Menu } from "lucide-react";

import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { NavigationSidebar } from "@/components/navigation/navigation-sidebar";
import { ServerSidebar } from "@/components/server/server-sidebar";
import { FullServer, Profile } from "@/types";

interface MobileToggleProps {
  server: FullServer;
  profile: Profile;
}

export const MobileToggle = ({ server, profile }: MobileToggleProps) => {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="mr-1 md:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[312px] gap-0 border-r border-white/10 p-0 sm:max-w-[312px]">
        <div className="w-[72px] shrink-0">
          <NavigationSidebar />
        </div>
        {/* Truyền server vào đây */}
        <ServerSidebar server={server} profile={profile} />
      </SheetContent>
    </Sheet>
  );
};
