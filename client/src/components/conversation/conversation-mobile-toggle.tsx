"use client";

import { Menu } from "lucide-react";

import { NavigationSidebar } from "@/components/navigation/navigation-sidebar";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { ConversationWithProfiles, Profile } from "@/types";
import { ConversationSidebar } from "./conversation-sidebar";

interface ConversationMobileToggleProps {
  conversations: ConversationWithProfiles[];
  currentProfile: Profile;
}

export const ConversationMobileToggle = ({
  conversations,
  currentProfile,
}: ConversationMobileToggleProps) => {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="fixed left-3 top-3 z-20 md:hidden"
          aria-label="Open direct messages"
        >
          <Menu className="h-5 w-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-[312px] gap-0 border-r border-white/10 p-0 sm:max-w-[312px]">
        <div className="w-[72px] shrink-0">
          <NavigationSidebar />
        </div>
        <ConversationSidebar
          conversations={conversations}
          currentProfile={currentProfile}
        />
      </SheetContent>
    </Sheet>
  );
};
