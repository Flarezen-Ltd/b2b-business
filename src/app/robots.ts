import type { MetadataRoute } from "next";
import { NAV } from "@/config/nav";

/** Signed-in pages of both apps; the area is not part of their URL. */
const PRIVATE = [...new Set(Object.values(NAV).flatMap((items) => items.map((item) => item.href)))];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // The longer rule wins: `/brand/` holds the public logo files, `/brand` is a signed-in page.
        allow: ["/", "/brand/"],
        disallow: ["/bff/", ...PRIVATE],
      },
    ],
  };
}
