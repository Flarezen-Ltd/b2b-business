"use client";

/* eslint-disable @next/next/no-img-element -- tenant logos come from arbitrary API hosts */
import Image from "next/image";
import { useBrand } from "@/components/providers/brand-provider";
import { cn } from "@/lib/utils/cn";

/**
 * A portal shows its uploaded logo, or its name. The platform always uses the bundled files:
 * the API holds only one logo, and the platform needs one for each theme.
 */
export function Logo({ className, onDark }: { className?: string; onDark?: boolean }) {
  const { logo, name, area } = useBrand();

  if (area === "portal") {
    if (logo) return <img src={logo} alt={name} className={cn("h-8 w-auto max-w-44 object-contain", className)} />;
    return (
      <span className={cn("inline-flex h-8 items-center font-display text-xl font-semibold tracking-tight", className)}>
        {name}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex h-8 items-center", className)}>
      {!onDark && (
        <Image
          src="/brand/logo.png"
          alt={name}
          width={2531}
          height={339}
          priority
          className="h-full w-auto dark:hidden"
        />
      )}
      <Image
        src="/brand/logo-light.png"
        alt={name}
        width={2531}
        height={339}
        priority
        className={cn("h-full w-auto", !onDark && "hidden dark:block")}
      />
    </span>
  );
}

/** Square mark for the collapsed sidebar. */
export function LogoMark({ className }: { className?: string }) {
  const { name, area } = useBrand();
  if (area !== "portal") {
    return (
      <Image
        src="/brand/icon.png"
        alt={name}
        width={512}
        height={512}
        className={cn("size-9 object-contain", className)}
      />
    );
  }
  return (
    <span
      className={cn(
        "grid size-9 place-items-center rounded-xl bg-brand-gradient text-sm font-bold text-brand-fg",
        className,
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
