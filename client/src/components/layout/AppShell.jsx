import { useAdminHoaRealtime } from "../../features/realtime/useHoaRealtime";
import { useAuthStore } from "../../store/authStore";
import { useAppTheme } from "../ui/useAppTheme";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";
import { MobileNav } from "./MobileNav";

export function AppShell({ title, subtitle, actions, children }) {
  useAppTheme();
  const { profile } = useAuthStore();
  useAdminHoaRealtime(profile?.hoa_id);

  return (
    <div className="flex min-h-screen">
      <a
        href="#admin-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[70] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900 focus:shadow-elevated"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar title={title} />
        <main id="admin-main" tabIndex={-1} className="flex-1 px-4 pb-24 pt-5 focus:outline-none sm:px-6 lg:px-8 lg:pb-10 lg:pt-7">
          <div className="mx-auto w-full max-w-[1440px]">
            <div className="mb-5 flex flex-col gap-4 lg:mb-6 md:flex-row md:items-end md:justify-between">
              <div className="min-w-0">
                <h1 className="text-xl font-bold tracking-tight text-slate-900 lg:text-2xl">{title}</h1>
                {subtitle && <p className="mt-1 max-w-2xl text-sm text-slate-500">{subtitle}</p>}
              </div>
              {actions && <div className="flex flex-wrap items-center gap-2 md:justify-end xl:shrink-0">{actions}</div>}
            </div>
            {children}
          </div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
