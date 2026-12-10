import { cloneElement, useId } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";
import { control } from "./tokens";

// Wraps a single control: connects its label, hint and error to it.
export function Field({ label, hint, error, optional, className, children }) {
  const generated = useId();
  const id = children.props.id ?? generated;
  const messageId = error || hint ? `${id}-message` : undefined;

  return (
    <div className={cn("min-w-0 space-y-1.5", className)}>
      <label htmlFor={id} className="block text-[13px] font-medium text-slate-700">
        {label}
        {optional && <span className="ml-1 font-normal text-slate-500">(optional)</span>}
      </label>
      {cloneElement(children, { id, "aria-describedby": messageId, "aria-invalid": error ? true : undefined })}
      {(error || hint) && (
        <p id={messageId} className={cn("text-xs", error ? "text-red-700" : "text-slate-500")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

export function Input({ className, ...props }) {
  return <input className={cn(control, "h-10", className)} {...props} />;
}

export function Select({ className, wrapperClassName, children, ...props }) {
  return (
    <span className={cn("relative block", wrapperClassName)}>
      <select className={cn(control, "h-10 appearance-none pr-8", className)} {...props}>
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
    </span>
  );
}

export function Textarea({ className, ...props }) {
  return <textarea className={cn(control, "min-h-[88px] resize-y py-2", className)} {...props} />;
}
