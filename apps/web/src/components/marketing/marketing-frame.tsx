import Link from "next/link";
import { PRIVACY_POLICY_PATH } from "@overload/shared/legal/privacy";
import { GainPeakLockup } from "@/components/brand/gainpeak-lockup";
import { ModeCta } from "./mode-cta";
import { SiteLinks } from "./marketing-nav";

/**
 * The public pages' frame (design doc §6 "Shared"; regrouped by OVE-119;
 * Overload 2.0 D design §6.1, §6.2, spec §8.5): a glass header and a footer of
 * plain links, in a 1200 px container. Not the app shell — no app navigation,
 * account menu, tour, or What's New dialog.
 *
 * md+: the lockup, Pricing · Help · Changelog (Changelog from 1024), and the
 * server-resolved actions on the right. Below md: the lockup, then "Sign in"
 * and the primary action with their short labels, and no menu button
 * (RD-D-9, RD-D-67); Pricing, Changelog and Help are in the footer and the
 * page.
 */
export function MarketingHeader() {
  return (
    <header className="glass sticky top-0 z-20 border-b border-edge">
      <nav
        aria-label="Site"
        className="mx-auto flex h-14 max-w-300 items-center gap-4 px-4 md:gap-5 md:px-6 lg:px-8"
      >
        <Link href="/" className="shrink-0 rounded-md">
          {/* Below 360 px the mark stands alone (named "GainPeak"), so the
              lockup and both actions fit at 320 px without a sideways
              scroll (RD-D-93). */}
          <GainPeakLockup size="md" className="max-[359px]:hidden" />
          <GainPeakLockup
            size="md"
            markOnly
            className="hidden max-[359px]:inline-flex"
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
    </header>
  );
}

const FOOTER_LINKS = [
  { href: "/pricing", label: "Pricing" },
  { href: "/changelog", label: "Changelog" },
  { href: "/help", label: "Help" },
  { href: PRIVACY_POLICY_PATH, label: "Privacy Policy" },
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
