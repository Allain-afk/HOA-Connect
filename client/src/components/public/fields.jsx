import { useId, useState } from "react";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { buttonStyles, focusRing, inputStyles } from "./styles";

export function Field({ label, action, hint, className, id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId ?? generatedId;

  return (
    <div className={className}>
      <FieldLabel htmlFor={id} action={action}>{label}</FieldLabel>
      <input id={id} className={inputStyles} {...props} />
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function PasswordField({ label, action, hint, className, id: providedId, ...props }) {
  const generatedId = useId();
  const id = providedId ?? generatedId;
  const [visible, setVisible] = useState(false);

  return (
    <div className={className}>
      <FieldLabel htmlFor={id} action={action}>{label}</FieldLabel>
      <div className="relative">
        <input id={id} type={visible ? "text" : "password"} className={cn(inputStyles, "pr-12")} {...props} />
        <button
          type="button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          aria-controls={id}
          className={cn(
            "absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-slate-500 hover:text-slate-900",
            focusRing
          )}
        >
          {visible ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}
        </button>
      </div>
      {hint && <p className="mt-1.5 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function FieldLabel({ htmlFor, action, children }) {
  return (
    <div className="mb-1.5 flex items-center justify-between gap-3">
      <label htmlFor={htmlFor} className="text-sm font-medium text-slate-900">{children}</label>
      {action}
    </div>
  );
}

export function Alert({ tone = "error", id, children }) {
  return (
    <div
      id={id}
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-2.5 rounded-lg border px-3.5 py-3 text-sm",
        tone === "error" ? "border-red-200 bg-red-50 text-red-800" : "border-amber-200 bg-amber-50 text-amber-900"
      )}
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span className="min-w-0 break-words">{children}</span>
    </div>
  );
}

export function SubmitButton({ loading, children, className, disabled, ...props }) {
  return (
    <button
      type="submit"
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonStyles({ block: true }), className)}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
