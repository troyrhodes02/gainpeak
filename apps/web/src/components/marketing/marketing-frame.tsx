import Link from "next/link";
import { PRIVACY_POLICY_PATH } from "@overload/shared/legal/privacy";
import { TERMS_PATH } from "@overload/shared/legal/versions";
import { GainPeakLockup } from "@/components/brand/gainpeak-lockup";
import { ModeCta } from "./mode-cta";
import { SiteLinks } from "./marketing-nav";

/**
 * The public pages' frame (design doc §6 "Shared"; regrouped by OVE-119;
 * Overload 2.0 D design §6.1, §6.2, spec §8.5; GainPeak 2.0 F3 RD-F-31 to
 * RD-F-33): a floating glass capsule header and a footer of plain links, in
 * a 1200 px container. Not the app shell — no app navigation, account menu,
 * tour, or What's New dialog.
 *
 * The capsule floats 12 px in from the edges (16 px from 768 px) and is the
 * one glass surface on the public pages: the `glass` utility, which is
 * `glassSolid` under Reduce Transparency and without blur support, and a
 * Canvas surface with a border in forced colours (marketing.css). The
 * header's own box is transparent and lets clicks through around the
 * capsule. The landing's hero runs up behind it.
 *
 * md+: the lockup, Pricing · Help · Changelog (Changelog from 1024), and the
 * server-resolved actions on the right. Below md: the lockup, then "Sign in"
 * and the primary action with their short labels, and no menu button
 * (RD-D-9, RD-D-67); Pricing, Changelog and Help are in the footer and the
 * page. Below 390 px the mark stands alone (named "GainPeak"): the capsule's
 * insets leave 24 px less than a full-width bar, so the lockup and both
 * actions fit from 320 px without a sideways scroll (RD-D-93, RD-F-32).
 */
export function MarketingHeader() {
  return (
    <header className="pointer-events-none sticky top-0 z-20 px-3 pt-3 md:px-4 md:pt-4">
      <div className="marketing-capsule glass layered-float pointer-events-auto mx-auto max-w-300 rounded-full">
        <nav
          aria-label="Site"
          className="flex h-13 items-center gap-3 px-3 md:gap-5 md:px-4 lg:px-5"
        >
          <Link href="/" className="shrink-0 rounded-md">
            <GainPeakLockup size="md" className="max-[389px]:hidden" />
            <GainPeakLockup
              size="md"
              markOnly
              className="hidden max-[389px]:inline-flex"
            />
          </Link>
          <SiteLinks />
          <div className="ml-auto hidden md:block">
            <ModeCta placement="header" />
          </div>
          <div className="ml-auto md:hidden">
            <ModeCta placement="header-compact" />
          </div>
        </nav>
      </div>
    </header>
  );
}

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/changelog", label: "Changelog" },
  { href: "/help", label: "Help" },
  { href: PRIVACY_POLICY_PATH, label: "Privacy Policy" },
  { href: TERMS_PATH, label: "Terms of Service" },
] as const;

export function MarketingFooter() {
  return (
    <footer className="border-t border-edge">
      <div className="mx-auto flex max-w-300 flex-col gap-4 px-4 py-10 text-sm text-text-secondary md:flex-row md:items-center md:justify-between md:px-6 lg:px-8">
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5">
          {FOOTER_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="inline-flex min-h-11 items-center rounded-md hover:text-foreground"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <p>© GainPeak</p>
      </div>
    </footer>
  );
}
