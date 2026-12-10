import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../../lib/utils";
import { container, focusRing } from "../../../components/public/styles";
import { FAQS } from "../content";
import { SectionHeading } from "./SectionHeading";

export function Faq() {
  const [open, setOpen] = useState(0);
  const baseId = useId();

  return (
    <section id="faq" className="scroll-mt-16 bg-white py-[4.5rem] lg:py-24">
      <div className={container}>
        <SectionHeading eyebrow="FAQ" title="Frequently asked questions" />

        <div className="mx-auto mt-12 max-w-3xl divide-y divide-slate-200 border-y border-slate-200">
          {FAQS.map((item, index) => {
            const isOpen = open === index;
            const buttonId = `${baseId}-q${index}`;
            const panelId = `${baseId}-a${index}`;
            return (
              <div key={item.q}>
                <h3>
                  <button
                    id={buttonId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpen(isOpen ? -1 : index)}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 rounded-md py-5 text-left text-base font-semibold text-slate-900 hover:text-primary-700",
                      focusRing
                    )}
                  >
                    {item.q}
                    <ChevronDown
                      aria-hidden
                      className={cn("h-5 w-5 shrink-0 text-slate-500 transition-transform duration-200", isOpen && "rotate-180")}
                    />
                  </button>
                </h3>
                <div
                  id={panelId}
                  role="region"
                  aria-labelledby={buttonId}
                  inert={!isOpen}
                  className={cn("grid transition-[grid-template-rows] duration-200 ease-out", isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]")}
                >
                  <div className="overflow-hidden">
                    <p className="pb-5 pr-9 leading-relaxed text-slate-500">{item.a}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
