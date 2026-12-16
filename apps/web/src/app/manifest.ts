import type { MetadataRoute } from "next";
import { THEME_COLORS } from "@overload/shared/appearance/appearance";
import { SITE_DESCRIPTION } from "@/lib/marketing/site";

/**
 * Minimal web app manifest: names, brand colors, and the GainPeak app icons
 * so an installed/home-screen shortcut carries the brand (Overload 2.0 phase
 * E1; RD-E-14, RD-E-21). The icons are derived from the master symbol by `npm
 * run brand:derive`: 192 and 512 opaque charcoal tiles, and a 512 maskable
 * tile with the symbol inside the central safe circle. The colors are the
 * dark canvas the tiles are drawn on. Not a full PWA (no offline/service
 * worker — the app deliberately has no offline mode).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GainPeak",
    short_name: "GainPeak",
    description: SITE_DESCRIPTION,
    start_url: "/",
    display: "standalone",
    background_color: THEME_COLORS.dark,
    theme_color: THEME_COLORS.dark,
    icons: [
      {
        src: "/brand/gainpeak-app-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/gainpeak-app-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/brand/gainpeak-app-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
