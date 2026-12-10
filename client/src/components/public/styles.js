import { cva } from "class-variance-authority";

/* Shared class recipes for the public-facing pages. The signed-in app keeps
   using components/ui, so these can change without affecting it. */

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2";

export const focusRingDark =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900";

export const buttonStyles = cva(
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-semibold transition-colors duration-150 disabled:pointer-events-none disabled:opacity-60",
  {
    variants: {
      variant: {
        primary: `bg-primary-600 text-white shadow-sm hover:bg-primary-700 ${focusRing}`,
        secondary: `border border-slate-200 bg-white text-slate-900 shadow-sm hover:border-slate-300 hover:bg-slate-50 ${focusRing}`,
        ghost: `text-slate-600 hover:bg-slate-100 hover:text-slate-900 ${focusRing}`,
        onDark: `border border-white/20 text-white hover:bg-white/10 ${focusRingDark}`,
      },
      size: {
        sm: "h-9 px-3.5 text-sm",
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-6 text-[15px]",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  }
);

export const container = "mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-10";

/* text-base below `sm` stops iOS from zooming into focused fields. */
export const inputStyles =
  "block h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-base text-slate-900 shadow-sm transition-colors placeholder:text-slate-500 hover:border-slate-400 focus:border-primary-600 focus:outline-none focus:ring-4 focus:ring-primary-600/15 disabled:cursor-not-allowed disabled:opacity-60 aria-[invalid=true]:border-red-600 [&:user-invalid]:border-red-600 sm:text-sm";
