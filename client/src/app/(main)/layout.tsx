// client/src/app/(main)/layout.tsx
import { NavigationSidebar } from "@/components/navigation/navigation-sidebar";

const MainLayout = async ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="h-full overflow-hidden bg-white dark:bg-[var(--nexus-main)]">
      <div className="fixed inset-y-0 z-30 hidden h-full w-[72px] flex-col md:flex">
        <NavigationSidebar />
      </div>
      <main className="h-full min-w-0 md:pl-[72px]">{children}</main>
    </div>
  );
};

export default MainLayout;
