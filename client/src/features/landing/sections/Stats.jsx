import { container } from "../../../components/public/styles";
import { CAPABILITIES } from "../content";

export function Stats() {
  return (
    <section aria-label="Product capabilities" className="border-y border-slate-200 bg-slate-50">
      <div className={`${container} py-9`}>
        <dl className="grid grid-cols-1 gap-y-6 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-slate-200">
          {CAPABILITIES.map((item) => (
            <div key={item.value} className="flex flex-col-reverse items-center px-3 text-center">
              <dt className="mt-1.5 text-sm text-slate-600">{item.label}</dt>
              <dd className="font-display text-lg font-bold tracking-tight text-slate-900">{item.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
