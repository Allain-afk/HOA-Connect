import { createElement } from "react";
import { Brand } from "./Brand";

/** Centered single-card shell for the no-login QR pages (payment, gate check-in). */
export function ServiceShell({ context, icon, eyebrow, title, children }) {
  return (
    <div className="public-ui flex min-h-dvh flex-col items-center justify-center bg-slate-50 px-4 py-8">
      <main className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center gap-1.5 text-center">
          <Brand />
          <span className="text-sm text-slate-500">{context}</span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated">
          <div className="bg-slate-900 px-6 py-5">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
              {createElement(icon, { className: "h-4 w-4", "aria-hidden": true })}
              {eyebrow}
            </p>
            <h1 className="mt-1.5 text-xl font-bold text-white">{title}</h1>
          </div>
          <div className="space-y-5 p-5 sm:p-6">{children}</div>
        </div>
      </main>
    </div>
  );
}
