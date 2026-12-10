import { Brand } from "../../../components/public/Brand";
import { container, focusRingDark } from "../../../components/public/styles";
import { cn } from "../../../lib/utils";
import { LegalFooter } from "../../auth/LegalFooter";
import { NAV_LINKS } from "../content";

const COLUMNS = [
  { title: "Product", links: NAV_LINKS },
  {
    title: "Community",
    links: [
      { label: "Our workspaces", href: "#roles" },
      { label: "Account access", href: "#access" },
      { label: "Help & questions", href: "#faq" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-slate-900">
      <div className={cn(container, "pt-14")}>
        <div className="grid grid-cols-2 gap-10 md:grid-cols-4">
          <div className="col-span-2">
            <Brand inverted />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Modern homeowners association management — billing, payments, residents, and visitors, all in one place.
            </p>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h2 className="text-sm font-semibold text-white">{column.title}</h2>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className={cn("rounded-sm text-sm text-slate-400 hover:text-white", focusRingDark)}>
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-2 border-t border-white/10 py-6 md:flex-row md:justify-between">
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} HOA-Connect. All rights reserved.</p>
          <LegalFooter className="mx-0 max-w-xl p-0 text-slate-400 md:text-right [&_button]:text-slate-200" />
        </div>
      </div>
    </footer>
  );
}
