"use client";

import { useState } from "react";
import { ProfileTab } from "./profile-tab";
import { SecurityTab } from "./security-tab";
import { DangerZoneTab } from "./danger-zone-tab";
import { AppearanceTab } from "./appearance-tab";
import { VoiceVideoTab } from "./voice-video-tab";
import { ArrowLeft, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Separator } from "../ui/separator";
import type { SimpleUser } from "@/app/(main)/(routes)/profile/page";
import { cn } from "@/lib/utils";

type Tab = "profile" | "security" | "appearance" | "voice" | "danger";

export const UserProfileCustom = ({ user }: { user: SimpleUser }) => {
  const [activeTab, setActiveTab] = useState<Tab>("profile");
  const router = useRouter();

  const renderContent = () => {
    switch (activeTab) {
      case "profile":
        return <ProfileTab user={user} />;
      case "security":
        return <SecurityTab />;
      case "appearance":
        return <AppearanceTab />;
      case "voice":
        return <VoiceVideoTab />;
      case "danger":
        return <DangerZoneTab />;
      default:
        return <ProfileTab user={user} />;
    }
  };

  const NavItem = ({
    tab,
    label,
    isDanger = false,
  }: {
    tab: Tab;
    label: string;
    isDanger?: boolean;
  }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={cn(
        "w-full rounded-md px-3 py-2 text-left text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60",
        activeTab === tab
          ? isDanger
            ? "bg-rose-500 text-white"
            : "bg-zinc-200 text-zinc-950 dark:bg-white/10 dark:text-white"
          : isDanger
            ? "text-rose-500 hover:bg-rose-500/10"
            : "text-zinc-600 hover:bg-zinc-200/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100",
      )}
    >
      {label}
    </button>
  );

  return (
    <div className="flex h-full w-full overflow-hidden bg-white text-zinc-900 dark:bg-[var(--nexus-main)] dark:text-zinc-100">
      {/* SIDEBAR LEFT */}
      <aside className="hidden w-[288px] shrink-0 justify-end border-r border-zinc-200 bg-[#f2f3f5] dark:border-white/10 dark:bg-[var(--nexus-sidebar)] md:flex">
        <nav className="flex w-full max-w-[244px] flex-col gap-1 px-3 py-10">
          <div className="px-3 pb-1">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Cài đặt người dùng
            </h3>
          </div>
          <NavItem tab="profile" label="Tài khoản của tôi" />
          <NavItem tab="security" label="Mật khẩu & Bảo mật" />

          <Separator className="my-3 bg-zinc-300 dark:bg-zinc-700" />

          <div className="px-3 pb-1">
            <h3 className="text-xs font-bold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              Cài đặt ứng dụng
            </h3>
          </div>
          <NavItem tab="appearance" label="Giao diện" />
          <NavItem tab="voice" label="Âm thanh & Video" />

          <Separator className="my-3 bg-zinc-300 dark:bg-zinc-700" />

          <NavItem tab="danger" label="Xóa tài khoản" isDanger />
        </nav>
      </aside>

      {/* CONTENT RIGHT */}
      <main className="relative flex min-w-0 flex-1 overflow-hidden">
        <div className="flex-1 overflow-y-auto scrollbar-thin">
          <div className="w-full max-w-[900px] px-5 pb-20 pt-6 md:px-10 md:py-10 lg:px-12">
          <div className="mb-6 md:hidden">
            <button
              onClick={() => router.push("/servers/me")}
              className="mb-3 inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </button>
            <select
              value={activeTab}
              onChange={(event) => setActiveTab(event.target.value as Tab)}
              className="w-full rounded-md border border-zinc-200 bg-zinc-100 px-3 py-2 text-sm text-zinc-900 outline-none focus:ring-2 focus:ring-indigo-500 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="profile">Tài khoản của tôi</option>
              <option value="security">Mật khẩu & Bảo mật</option>
              <option value="appearance">Giao diện</option>
              <option value="voice">Âm thanh & Video</option>
              <option value="danger">Xóa tài khoản</option>
            </select>
          </div>
          <div className="mb-8 border-b border-zinc-200 pb-4 dark:border-white/10">
            <h2 className="text-2xl font-bold tracking-normal text-zinc-900 dark:text-white">
              {activeTab === "profile" && "Tài khoản của tôi"}
              {activeTab === "security" && "Mật khẩu & Bảo mật"}
              {activeTab === "appearance" && "Giao diện"}
              {activeTab === "voice" && "Cài đặt Âm thanh & Video"}
              {activeTab === "danger" && "Vùng nguy hiểm"}
            </h2>
          </div>
          {renderContent()}
          </div>
        </div>

        {/* ESCAPE BUTTON */}
        <div className="hidden w-[116px] shrink-0 pt-10 md:block">
          <button
            onClick={() => router.push("/servers/me")}
            className="group flex cursor-pointer flex-col items-center justify-center focus-visible:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-zinc-400 transition group-hover:bg-zinc-200 group-focus-visible:ring-2 group-focus-visible:ring-indigo-400/60 dark:border-zinc-500 dark:group-hover:bg-white/10">
              <X className="h-5 w-5 text-zinc-500 group-hover:text-zinc-800 dark:text-zinc-400 dark:group-hover:text-zinc-200" />
            </div>
            <span className="mt-1 text-[10px] font-semibold uppercase text-zinc-500 dark:text-zinc-400">
              ESC
            </span>
          </button>
        </div>
      </main>
    </div>
  );
};
