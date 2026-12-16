import type { Metadata } from "next";
import { PUBLIC_SITE_ORIGIN } from "@overload/shared/site/origin";

/**
 * Public-site constants (Public Landing Page & Changelog, spec §11; RD-15).
 * Pure. The canonical origin is the owner-confirmed production host; every
 * public page's canonical URL and the sitemap use it, whatever deployment
 * renders them, so a preview never competes with production in search. It
 * lives in the shared package since Overload 2.0 A5 (RD-A5-22), because the
 * iPhone shares help links on it; re-exported here unchanged.
 */
export { PUBLIC_SITE_ORIGIN };

export const SITE_DESCRIPTION =
  "A strength training log that tells you, per lift, whether to progress, hold, or deload.";

/**
 * The indexable public pages, in sitemap order. Legal pages join once
 * published. Help & guides replaced `/support` (Overload 2.0 A5, RD-A5-11);
 * the sitemap adds every help topic and article under `/help`.
 */
export const INDEXABLE_PUBLIC_PATHS = [
  "/",
  "/pricing",
  "/changelog",
  "/help",
  "/privacy",
] as const;

/**
 * Static assets public pages need crawlers to fetch: framework JS/CSS, the
 * social card and icons, brand images, and the landing screenshots (review
 * finding 1 on PR #121). Allowing them reveals nothing private.
 */
export const CRAWLABLE_ASSET_PREFIXES = [
  "/_next/static/",
  "/_next/image",
  "/marketing/",
  "/brand/",
  "/opengraph-image",
  "/icon",
  "/apple-icon",
  "/favicon.ico",
  "/manifest.webmanifest",
] as const;

/** Absolute canonical URL for a public path. */
export function canonicalUrl(path: string): string {
  return path === "/"
    ? `${PUBLIC_SITE_ORIGIN}/`
    : `${PUBLIC_SITE_ORIGIN}${path}`;
}

/**
 * The social image (Overload 2.0 D, RD-D-112): `src/app/opengraph-image.png`,
 * served at `/opengraph-image.png`. Its alt text is the same string as
 * `opengraph-image.alt.txt` (a unit test keeps them equal). Every public page
 * names it, because a page's own `openGraph` replaces the root's
 * file-convention image rather than merging with it. The URL is absolute on
 * the canonical origin, like `og:url`: a relative URL would resolve against
 * the root layout's `metadataBase`, which falls back to localhost wherever
 * `NEXT_PUBLIC_SITE_URL` is unset.
 */
export const SOCIAL_IMAGE = {
  url: `${PUBLIC_SITE_ORIGIN}/opengraph-image.png`,
  width: 1200,
  height: 630,
  alt: "Overload's Today screen from a demo account, beside the Overload logo.",
} as const;

/** Metadata for one public page: title, description, canonical, social card. */
export function publicPageMetadata(input: {
  path: string;
  title: string;
  description: string;
  index?: boolean;
}): Metadata {
  const url = canonicalUrl(input.path);
  return {
    title: input.title,
    description: input.description,
    alternates: { canonical: url },
    openGraph: {
      title: input.title,
      description: input.description,
      url,
      siteName: "Overload",
      type: "website",
      images: [{ ...SOCIAL_IMAGE }],
    },
    robots: input.index === false ? { index: false, follow: true } : undefined,
  };
}

/** Whether this deployment is production (Vercel sets VERCEL_ENV). */
export function isProductionDeployment(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.VERCEL_ENV === "production";
}
