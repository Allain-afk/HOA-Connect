import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.97]",
  {
    variants: {
      variant: {
        default:
          "btn-gradient shadow-blue-sm font-semibold text-white",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        outline:
          "border border-primary/30 bg-white text-primary shadow-sm hover:bg-primary-50 hover:border-primary/50",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-primary-50 hover:text-primary-600",
        ghost:
          "hover:bg-primary-50 hover:text-primary-700 text-muted-foreground",
        link:
          "text-primary underline-offset-4 hover:underline",
        "blue-soft":
          "bg-primary-50 text-primary-700 border border-primary-100 hover:bg-primary-100 shadow-blue-sm",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm:      "h-8 rounded-md px-3 text-xs",
        lg:      "h-10 rounded-lg px-6 text-base",
        icon:    "h-9 w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

export function Button({ 
  className, 
  variant, 
  size, 
  children, 
  asChild = false, 
  type, 
  isLoading = false,
  disabled,
  ...props 
}) {
  if (asChild) {
    return (
      <Slot
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  return (
    <button
      className={cn(buttonVariants({ variant, size, className }))}
      type={type ?? "button"}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span className="opacity-0">{children}</span>
        </>
      ) : (
        children
      )}
    </button>
  );
}
