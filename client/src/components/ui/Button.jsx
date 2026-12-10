import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";
import { focusRing } from "./tokens";

const buttonStyles = cva(
  `inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${focusRing}`,
  {
    variants: {
      variant: {
        primary: "border-primary-600 bg-primary-600 text-white hover:border-primary-700 hover:bg-primary-700",
        secondary: "border-slate-300 bg-white text-slate-700 hover:bg-slate-50 hover:text-slate-900",
        ghost: "border-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900",
        danger: "border-transparent text-red-700 hover:bg-red-50",
      },
      size: {
        sm: "h-8 px-2.5 text-[13px]",
        md: "h-9 px-3.5",
        icon: "h-8 w-8",
        lg: "h-11 px-4",
        xl: "h-14 px-6 text-base",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export function Button({ className, variant, size, block, asChild = false, isLoading, disabled, children, ...props }) {
  const classes = cn(buttonStyles({ variant, size, block }), className);

  if (asChild) {
    return (
      <Slot className={classes} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button type="button" className={classes} disabled={disabled || isLoading} {...props}>
      {isLoading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
