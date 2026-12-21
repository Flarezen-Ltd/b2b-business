"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { Moon, Sun } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils/cn";

// The landing keeps its own pre-shadcn button look.
const buttonStyles = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-200 select-none disabled:pointer-events-none disabled:opacity-55 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-1",
  {
    variants: {
      variant: {
        primary:
          "shine bg-brand-gradient text-brand-fg shadow-[0_8px_24px_-8px_var(--ring)] hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-10px_var(--ring)] hover:brightness-110",
        secondary: "bg-surface-2 text-fg border border-line hover:border-brand-1/60 hover:bg-surface",
        outline: "border border-line bg-transparent text-fg hover:bg-surface-2",
        ghost: "text-muted hover:text-fg hover:bg-surface-2",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4 text-sm",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function ButtonLink({
  className,
  variant,
  size,
  ...props
}: ComponentProps<typeof Link> & VariantProps<typeof buttonStyles>) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const dark = !root.classList.contains("dark");
    root.classList.toggle("dark", dark);
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `theme=${dark ? "dark" : "light"}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      title="Toggle theme"
      className={buttonStyles({ variant: "ghost", size: "icon" })}
    >
      <Sun className="hidden size-[18px] dark:block" />
      <Moon className="size-[18px] dark:hidden" />
    </button>
  );
}
