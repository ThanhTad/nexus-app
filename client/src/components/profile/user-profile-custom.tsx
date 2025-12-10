"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ProfileTab } from "./profile-tab";
import { SecurityTab } from "./security-tab";
import { DangerZoneTab } from "./danger-zone-tab";
import type { SimpleUser } from "@/app/(main)/(routes)/profile/page";

type Tab = "profile" | "security" | "danger";

export const UserProfileCustom = ({ user }: { user: SimpleUser }) => {
  const [activeTab, setActiveTab] = useState<Tab>("profile");

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return <ProfileTab user={user} />;
      case "security":
        return <SecurityTab />;
      case "danger":
        return <DangerZoneTab />;
      default:
        return <ProfileTab user={user} />;
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
      <div className="md:col-span-1">
        <nav className="flex flex-col space-y-2">
          <Button
            variant={activeTab === "profile" ? "secondary" : "ghost"}
            className="justify-start"
            onClick={() => setActiveTab("profile")}
          >
            Thông tin cá nhân
          </Button>
          <Button
            variant={activeTab === "security" ? "secondary" : "ghost"}
            className="justify-start"
            onClick={() => setActiveTab("security")}
          >
            Bảo mật
          </Button>
          <Button
            variant={activeTab === "danger" ? "destructive" : "ghost"}
            className="justify-start text-rose-500 hover:text-rose-600"
            onClick={() => setActiveTab("danger")}
          >
            Vùng nguy hiểm
          </Button>
        </nav>
      </div>

      <div className="md:col-span-3">{renderContent()}</div>
    </div>
  );
};
