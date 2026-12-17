import type { ReactNode } from "react";
import {
  MarketingFooter,
  MarketingHeader,
} from "@/components/marketing/marketing-frame";
import { MAIN_ID, SkipLink } from "@/components/shell/skip-link";
// The public pages' own CSS: the header capsule's forced-colours fallback
// and the landing's scoped motion (GainPeak 2.0 F3, RD-F-41).
import "./marketing.css";

/**
 * The public pages (Public Landing Page & Changelog, spec §6): landing,
 * pricing, changelog. Reachable signed in or out (the proxy lists them
 * as public); they read no account data. Static except the Suspense-wrapped
 * call-to-action parts, which resolve per request.
 */
export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-background text-foreground">
      <SkipLink />
      <MarketingHeader />
      <main id={MAIN_ID} className="flex-1 outline-none">
        {children}
      </main>
      <MarketingFooter />
    </div>
  );
}
