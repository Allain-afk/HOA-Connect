import * as Menu from "@radix-ui/react-dropdown-menu";
import { ChevronDown, LogOut } from "lucide-react";
import { cn } from "../../lib/utils";
import { useAuthStore } from "../../store/authStore";
import { focusRingDark, menuContent, menuItem } from "./tokens";
import { useSignOut } from "./useSignOut";

// Account button for the navy headers of the resident and guard workspaces.
export function AccountMenu({ detail }) {
  const profile = useAuthStore((state) => state.profile);
  const signOut = useSignOut();
  const name = profile?.full_name ?? "Your account";

  return (
    <Menu.Root modal={false}>
      <Menu.Trigger
        aria-label={`Account menu for ${name}`}
        className={cn("flex h-11 min-w-11 items-center gap-2 rounded-md px-1.5 text-white transition-colors hover:bg-white/10", focusRingDark)}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-xs font-semibold" aria-hidden="true">
          {name[0]?.toUpperCase()}
        </span>
        <span className="hidden max-w-40 truncate text-sm font-medium lg:block">{name}</span>
        <ChevronDown className="hidden h-4 w-4 text-slate-300 lg:block" aria-hidden="true" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content align="end" sideOffset={8} collisionPadding={12} className={cn(menuContent, "w-60")}>
          <Menu.Label className="px-3 py-2">
            <span className="block truncate text-sm font-semibold text-slate-900">{name}</span>
            <span className="block text-xs capitalize text-slate-500">{detail ?? profile?.role}</span>
          </Menu.Label>
          <Menu.Separator className="my-1 h-px bg-slate-200" />
          <Menu.Item onSelect={signOut} className={cn(menuItem, "min-h-11")}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
