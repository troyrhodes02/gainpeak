/**
 * The public site's canonical origin (Public Landing Page & Changelog, spec
 * §11, RD-15; moved here from apps/web/src/lib/marketing/site.ts in Overload
 * 2.0 A5, spec RD-A5-22). The owner-confirmed Production host: every public
 * page's canonical URL, the sitemap, the Privacy Policy link the iPhone opens
 * and a shared help link use it, whatever deployment renders them. A constant,
 * not an environment read (rule B3e).
 *
 * GainPeak domain cutover (GAIN-375): `https://gainpeak.app`, the canonical
 * apex (`www.gainpeak.app` redirects to it). It ships with the GainPeak 2.0
 * release, which merges only once `gainpeak.app` serves Production. The
 * legacy `www.overloadtraining.app` keeps serving the same deployment (the
 * installed iPhone builds' API), but is no longer the canonical origin.
 */
export const PUBLIC_SITE_ORIGIN = "https://gainpeak.app";
