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
        <Button variant="ghost" size="icon" className="md:hidden">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 flex gap-0">
        <div className="w-[72px]">
          <NavigationSidebar />
        </div>
        {/* Truyền server vào đây */}
        <ServerSidebar server={server} profile={profile} />
      </SheetContent>
    </Sheet>
  );
};
