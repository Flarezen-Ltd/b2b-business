import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

/** The landing page's own button, so restyling the app's buttons never changes it. */
const landingButton = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-200 select-none active:scale-[0.98] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "shine bg-brand-gradient text-brand-fg shadow-[0_8px_24px_-8px_var(--ring)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-10px_var(--ring)] hover:brightness-110",
        outline: "border bg-transparent hover:border-brand-1/60 hover:bg-accent hover:text-accent-foreground",
        secondary: "border bg-secondary text-secondary-foreground hover:border-brand-1/60 hover:bg-card",
      },
      size: {
        sm: "h-8 gap-1.5 rounded-lg px-3 has-[>svg]:px-2.5",
        lg: "h-12 px-6 text-base has-[>svg]:px-4",
      },
    },
    defaultVariants: { variant: "default" },
  },
);

export function LandingButton({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof landingButton>) {
  return <Link className={cn(landingButton({ variant, size }), className)} {...props} />;
}
