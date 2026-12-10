import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { cn } from "../../../lib/utils";
import { buttonStyles, container } from "../../../components/public/styles";
import { ACCESS_OPTIONS } from "../content";
import { SectionHeading } from "./SectionHeading";

export function Pricing() {
  return (
    <section id="access" className="scroll-mt-16 border-y border-slate-200 bg-slate-50 py-[4.5rem] lg:py-24">
      <div className={container}>
        <SectionHeading
          eyebrow="Get connected"
          title="Your community workspace awaits"
          description="Sign in with the account provided for your role. Need access? Contact your HOA administrator."
        />

        <ul className="mx-auto mt-12 grid max-w-md grid-cols-1 gap-6 lg:max-w-6xl lg:grid-cols-3 lg:items-stretch">
          {ACCESS_OPTIONS.map((tier) => (
            <li
              key={tier.name}
              className={cn(
                "relative flex flex-col rounded-2xl border bg-white p-7 sm:p-8",
                tier.highlighted ? "border-primary-600 shadow-elevated ring-1 ring-primary-600" : "border-slate-200 shadow-sm"
              )}
            >
              {tier.highlighted && (
                <p className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full bg-primary-600 px-3.5 py-1 text-xs font-semibold text-white">
                  Resident access
                </p>
              )}
              <h3 className="text-lg font-bold text-slate-900">{tier.name}</h3>
              {/* Fixed minimum heights keep prices and lists level across cards. */}
              <p className="mt-1.5 text-sm leading-relaxed text-slate-500 lg:min-h-[3rem]">{tier.desc}</p>
              <ul className="mt-6 flex-1 space-y-3 border-t border-slate-200 pt-6">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-3 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden />
                    {feature}
                  </li>
                ))}
              </ul>
              <Link
                to="/login"
                className={cn(buttonStyles({ variant: tier.highlighted ? "primary" : "secondary", block: true }), "mt-8")}
              >
                {tier.cta}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
