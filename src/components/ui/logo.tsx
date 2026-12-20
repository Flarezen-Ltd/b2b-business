"use client";

/* eslint-disable @next/next/no-img-element -- tenant logos come from arbitrary API hosts */
import Image from "next/image";
import { useEffect, useState } from "react";
import { useBrand } from "@/components/providers/brand-provider";
import { cn } from "@/lib/utils/cn";

/** Width and height of the platform's own logo files (2531 x 339), shared by every portal's logo. */
export const LOGO_BOX = "aspect-[2531/339]";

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
export function Logo({ className, onDark }: { className?: string; onDark?: boolean }) {
  const { logo, logoDark, name, area } = useBrand();
  const artwork = useCroppedLogo(area === "portal" ? logo : null);
  const darkArtwork = useCroppedLogo(area === "portal" ? logoDark : null);

  if (area === "portal") {
    // The same box as the platform's logo, whatever shape the upload is; the artwork fills all of it.
    if (logo) {
      const dark = logoDark && (darkArtwork ?? logoDark);
      return (
        <span className={cn("inline-flex h-8 max-w-full items-center", LOGO_BOX, className)}>
          {(!onDark || !dark) && (
            <img src={artwork ?? logo} alt={name} className={cn("size-full object-fill", dark && "dark:hidden")} />
          )}
          {dark && (
            <img src={dark} alt={name} className={cn("size-full object-fill", !onDark && "hidden dark:block")} />
          )}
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
