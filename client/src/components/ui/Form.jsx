import React, { forwardRef, useId } from "react";
import { cn } from "../../lib/utils";

export const Input = forwardRef(function Input(
  { className, id: providedId, "aria-describedby": ariaDescribedby, error, ...props },
  ref
) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <input
      ref={ref}
      id={id}
      className={cn(
        "flex h-9 w-full rounded-lg border border-input bg-white px-3 py-1 text-sm shadow-sm transition-all duration-150",
        "placeholder:text-muted-foreground/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary/60",
        "hover:border-primary/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive/60",
        className
      )}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error ${ariaDescribedby || ""}`.trim() : ariaDescribedby}
      {...props}
    />
  );
});

export function Label({ className, children, htmlFor, ...props }) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("block text-xs font-semibold leading-none text-foreground/80 mb-1.5 uppercase tracking-wide cursor-pointer", className)}
      {...props}
    >
      {children}
    </label>
  );
}

export function Select({ className, id: providedId, "aria-describedby": ariaDescribedby, error, children, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <select
      id={id}
      className={cn(
        "flex h-9 w-full rounded-lg border border-input bg-white px-3 py-1 text-sm shadow-sm transition-all duration-150",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary/60",
        "hover:border-primary/40",
        "disabled:cursor-not-allowed disabled:opacity-50",
        error && "border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive/60",
        className
      )}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error ${ariaDescribedby || ""}`.trim() : ariaDescribedby}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, id: providedId, "aria-describedby": ariaDescribedby, error, ...props }) {
  const generatedId = useId();
  const id = providedId || generatedId;

  return (
    <textarea
      id={id}
      className={cn(
        "flex min-h-[80px] w-full rounded-lg border border-input bg-white px-3 py-2 text-sm shadow-sm transition-all duration-150",
        "placeholder:text-muted-foreground/60",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 focus-visible:border-primary/60",
        "hover:border-primary/40",
        "disabled:cursor-not-allowed disabled:opacity-50 resize-none",
        error && "border-destructive focus-visible:ring-destructive/20 focus-visible:border-destructive/60",
        className
      )}
      aria-invalid={!!error}
      aria-describedby={error ? `${id}-error ${ariaDescribedby || ""}`.trim() : ariaDescribedby}
      {...props}
    />
  );
}

export function FormField({ label, error, children, className, id: providedId }) {
  const generatedId = useId();
  const id = providedId || generatedId;
  
  // Clone children to inject id and error if they are our custom components
  const enhancedChildren = React.Children.map(children, child => {
    if (React.isValidElement(child) && (child.type === Input || child.type === Select || child.type === Textarea)) {
      return React.cloneElement(child, { id, error });
    }
    return child;
  });

  return (
    <div className={cn("space-y-1", className)}>
      {label && <Label htmlFor={id}>{label}</Label>}
      {enhancedChildren}
      {error && (
        <p id={`${id}-error`} className="text-xs text-destructive mt-1 flex items-center gap-1 animate-in fade-in slide-in-from-top-1 duration-200">
          {error}
        </p>
      )}
    </div>
  );
}
