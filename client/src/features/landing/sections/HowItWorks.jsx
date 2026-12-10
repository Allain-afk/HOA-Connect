import { createElement } from "react";
import { Building2, ReceiptText, UserPlus } from "lucide-react";
import { container } from "../../../components/public/styles";
import { STEPS } from "../content";
import { SectionHeading } from "./SectionHeading";

const ICONS = [Building2, UserPlus, ReceiptText];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-16 border-y border-slate-200 bg-slate-50 py-[4.5rem] lg:py-24">
      <div className={container}>
        <SectionHeading eyebrow="How it works" title="Three steps to a happier HOA" />

        <ol className="mx-auto mt-12 grid max-w-xl grid-cols-1 lg:max-w-none lg:grid-cols-3 lg:gap-8">
          {STEPS.map((step, index) => (
            <li key={step.title} className="relative flex gap-5 pb-10 last:pb-0 lg:flex-col lg:gap-6 lg:pb-0">
              {/* Connector: vertical when stacked, horizontal in a row. */}
              {index < STEPS.length - 1 && (
                <span
                  aria-hidden
                  className="absolute bottom-0 left-6 top-12 w-px bg-slate-300 lg:bottom-auto lg:left-12 lg:right-[-2rem] lg:top-6 lg:h-px lg:w-auto"
                />
              )}
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-primary-600 shadow-sm">
                {createElement(ICONS[index], { className: "h-5 w-5", "aria-hidden": true })}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-teal-700">Step {index + 1}</p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-slate-500">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
