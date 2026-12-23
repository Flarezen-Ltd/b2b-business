"use client";

/* eslint-disable @next/next/no-img-element -- tenant logos come from arbitrary API hosts */
import Image from "next/image";
import { useEffect, useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { cn } from "@/lib/utils/cn";

const trimmed = new Map<string, Promise<string | null>>();

/**
 * The platform's logo files are cropped right to the artwork, so a portal's logo has to be too, or
 * its empty margins make it look small beside them. Returns a copy without the transparent edges,
 * or null when there is nothing to trim (or the image can't be read, e.g. it is on another site).
 */
async function trimEdges(src: string): Promise<string | null> {
  try {
    const img = new window.Image();
    img.src = src;
    await img.decode();
    const longest = Math.max(img.naturalWidth, img.naturalHeight);
    if (!longest) return null;
    // Small and vector images are drawn larger, so that the cropped copy stays sharp.
    const scale = longest < 1024 ? 1024 / longest : Math.min(1, 2048 / longest);
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    ctx.drawImage(img, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);
    let [left, top, right, bottom] = [width, height, -1, -1];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (data[(y * width + x) * 4 + 3] > 8) {
          if (x < left) left = x;
          if (x > right) right = x;
          if (y < top) top = y;
          if (y > bottom) bottom = y;
        }
      }
    }
    if (right < 0) return null;
    const [w, h] = [right - left + 1, bottom - top + 1];
    if (w >= width * 0.98 && h >= height * 0.98) return null;
    const out = document.createElement("canvas");
    out.width = w;
    out.height = h;
    out.getContext("2d")!.drawImage(canvas, left, top, w, h, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((done) => out.toBlob(done, "image/png"));
    return blob ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

/** The logo to draw: the original at first, then a copy cropped to its artwork once that is ready. */
export function useCroppedLogo(src: string | null) {
  const [ready, setReady] = useState<{ src: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!src) return;
    let live = true;
    if (!trimmed.has(src)) trimmed.set(src, trimEdges(src));
    trimmed.get(src)!.then((url) => live && setReady({ src, url }));
    return () => {
      live = false;
    };
  }, [src]);
  return src && ready?.src === src && ready.url ? ready.url : src;
}

/**
 * A portal shows its uploaded logos (light, and dark when given), or its name. The platform always
 * uses its bundled files.
 */
export function Logo({ className }: { className?: string }) {
  const { logo, logoDark, name, area } = useBrand();
  const artwork = useCroppedLogo(area === "portal" ? logo : null);
  const darkArtwork = useCroppedLogo(area === "portal" ? logoDark : null);

  if (area === "portal") {
    if (logo) {
      const dark = logoDark && (darkArtwork ?? logoDark);
      return (
        <span className={cn("inline-flex h-8 max-w-full items-center gap-2.5", className)}>
          <img
            src={artwork ?? logo}
            alt=""
            className={cn("aspect-square h-full rounded-md object-contain", dark && "dark:hidden")}
          />
          {dark && (
            <img src={dark} alt="" className="hidden aspect-square h-full rounded-md object-contain dark:block" />
          )}
          <span className="truncate font-display text-base font-semibold tracking-tight">{name}</span>
        </span>
      );
    }
    return (
      <span className={cn("inline-flex h-8 items-center font-display text-xl font-semibold tracking-tight", className)}>
        {name}
      </span>
    );
  }

  return (
    <span className={cn("inline-flex h-8 items-center", className)}>
      <Image
        src="/brand/logo.png"
        alt={name}
        width={2531}
        height={339}
        priority
        className="h-full w-auto dark:hidden"
      />
      <Image
        src="/brand/logo-light.png"
        alt={name}
        width={2531}
        height={339}
        priority
        className="hidden h-full w-auto dark:block"
      />
    </span>
  );
}

/** Square mark for the collapsed sidebar. */
export function LogoMark({ className }: { className?: string }) {
  const { name, area, logo, logoDark } = useBrand();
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
  if (logo) {
    return (
      <span className={cn("grid size-9 place-items-center", className)}>
        <img src={logo} alt={name} className={cn("size-full object-contain", logoDark && "dark:hidden")} />
        {logoDark && <img src={logoDark} alt={name} className="hidden size-full object-contain dark:block" />}
      </span>
    );
  }
  return (
    <span
      className={cn(
        "grid size-9 place-items-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground",
        className,
      )}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
