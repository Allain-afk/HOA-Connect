import { cn } from "../../../lib/utils";

export function SectionHeading({ eyebrow, title, description, align = "center", className }) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <p className="text-sm font-semibold text-teal-700">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">{title}</h2>
      {description && <p className="mt-4 leading-relaxed text-slate-500 sm:text-lg">{description}</p>}
    </div>
  );
}
