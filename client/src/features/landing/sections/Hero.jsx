import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { cn } from "../../../lib/utils";
import { buttonStyles, container } from "../../../components/public/styles";
import { DashboardPreview } from "./DashboardPreview";

const ASSURANCES = ["Monthly invoicing", "Resident portal", "QR visitor check-in"];

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-slate-50 to-white">
      <div className="bg-grid-light absolute inset-0" aria-hidden />
      <div className={cn(container, "relative grid grid-cols-1 items-center gap-12 py-12 sm:py-[4.5rem] lg:grid-cols-12 lg:gap-10 lg:py-[5.25rem]")}>
        <div className="min-w-0 animate-fade-in lg:col-span-5">
          <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
            <span className="h-2 w-2 rounded-full bg-teal-600" aria-hidden />
            Built for Philippine HOA workflows
          </p>
          <h1 className="mt-6 text-[40px] font-extrabold leading-[1.08] tracking-tight text-slate-900 sm:text-[52px] lg:text-[44px] xl:text-[52px]">
            Smarter HOA management, <span className="text-primary-600">from billing to the gate.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-500">
            Bring dues, payment records, community updates, and visitor check-ins together —
            so your board can focus on the community, not the spreadsheets.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/login" className={cn(buttonStyles({ size: "lg" }), "group")}>
              Access your HOA
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
            <Link to="/login" className={buttonStyles({ variant: "secondary", size: "lg" })}>
              Sign in
            </Link>
          </div>
          <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm xl:flex-nowrap xl:gap-x-3 xl:text-xs 2xl:text-sm text-slate-500">
            {ASSURANCES.map((item) => (
              <li key={item} className="flex items-center gap-1.5 xl:whitespace-nowrap">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 lg:col-span-7">
          <DashboardPreview />
        </div>
      </div>
    </section>
  );
}
