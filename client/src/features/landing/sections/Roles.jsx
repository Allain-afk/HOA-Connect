import { createElement } from "react";
import { LayoutDashboard, House, ShieldCheck } from "lucide-react";
import { container } from "../../../components/public/styles";
import { ROLES } from "../content";
import { SectionHeading } from "./SectionHeading";

const ICONS = [LayoutDashboard, House, ShieldCheck];

export function Roles() {
  return (
    <section id="roles" className="scroll-mt-20 bg-white py-[4.5rem] lg:py-24">
      <div className={container}>
        <SectionHeading eyebrow="One community, connected" title="Built for every HOA role"
          description="Purposeful workspaces for the people who keep your community running." />
        <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3">
          {ROLES.map((item, index) => (
            <li key={item.role} className="public-card flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50 text-primary-600">
                {createElement(ICONS[index], { className: "h-5 w-5", "aria-hidden": true })}
              </span>
              <p className="mt-5 text-sm font-semibold text-teal-700">{item.role}</p>
              <h3 className="mt-2 text-xl font-bold text-slate-900">{item.title}</h3>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              <p className="mt-6 border-t border-slate-200 pt-4 text-sm leading-relaxed text-slate-600">{item.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
