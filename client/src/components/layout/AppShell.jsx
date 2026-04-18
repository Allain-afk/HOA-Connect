import { useAdminHoaRealtime } from "../../features/realtime/useHoaRealtime";
import { useAuthStore } from "../../store/authStore";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNav } from "./MobileNav";

export function AppShell({ title, subtitle, actions, children }) {
  const { profile } = useAuthStore();
  useAdminHoaRealtime(profile?.hoa_id);

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex flex-1 flex-col min-w-0">
        <Topbar title={title} subtitle={subtitle} actions={actions} />
        <main className="flex-1 p-4 lg:p-6 pb-20 lg:pb-6 animate-fade-in">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
