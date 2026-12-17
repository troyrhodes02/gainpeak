import Link from "next/link";
import type { ReactNode } from "react";
import { GainPeakLockup } from "@/components/brand/gainpeak-lockup";
import { MarketingFooter } from "@/components/marketing/marketing-frame";
import { SiteLinks } from "@/components/marketing/marketing-nav";
import { ModeCta } from "@/components/marketing/mode-cta";
import { MAIN_ID, SkipLink } from "@/components/shell/skip-link";
import {
  CONCEPTS,
  CONCEPTS_INDEX_HREF,
  type ConceptId,
} from "@/lib/marketing/concepts/catalog";
import { cn } from "@/lib/utils";
import { MotionRoot } from "./motion-root";

/**
 * The frame of one landing concept preview (GainPeak 2.0 phase F, F2): the
 * skip link, the concept's header (the live links and server-resolved
 * actions in the concept's shape), `main`, the live footer, and the small
 * preview switcher. Not the live frame: the live landing is unchanged.
 *
 * Headers: `bar` is the live glass bar (A); `solid` an opaque canvas bar
 * (B); `capsule` a floating glass capsule inset from the edges (C). Glass is
 * the `glass` utility, which is `glassSolid` under Reduce Transparency and
 * without blur support.
 */
export type HeaderShape = "bar" | "solid" | "capsule";

function Lockup() {
  return (
    <Link href="/" className="shrink-0 rounded-md">
      <GainPeakLockup size="md" className="max-[359px]:hidden" />
      <GainPeakLockup
        size="md"
        markOnly
        className="hidden max-[359px]:inline-flex"
      />
    </Link>
  );
}

function ConceptHeader({ shape }: { shape: HeaderShape }) {
  const nav = (
    <nav
      aria-label="Site"
      className={cn(
        "mx-auto flex h-14 max-w-300 items-center gap-4 px-4 md:gap-5 md:px-6 lg:px-8",
        shape === "capsule" && "h-13 px-3 md:px-4 lg:px-5",
      )}
    >
      <Lockup />
      <SiteLinks />
      <div className="ml-auto hidden md:block">
        <ModeCta placement="header" />
      </div>
      <div className="ml-auto md:hidden">
        <ModeCta placement="header-compact" />
      </div>
    </nav>
  );
  if (shape === "capsule") {
    return (
      <header className="sticky top-3 z-20 px-3 md:top-4 md:px-6">
        <div className="glass layered-float mx-auto max-w-300 rounded-full">
          {nav}
        </div>
      </header>
    );
  }
  return (
    <header
      className={cn(
        "sticky top-0 z-20 border-b border-edge",
        shape === "bar" ? "glass" : "bg-canvas",
      )}
    >
      {nav}
    </header>
  );
}

/** The fixed preview badge: which concept this is, and a hop to the others. */
function ConceptSwitcher({ current }: { current: ConceptId | null }) {
  return (
    <nav
      aria-label="Landing concepts"
      className="glass layered-float fixed right-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 flex items-center gap-0.5 rounded-full p-1 text-[13px] font-medium md:right-5 md:bottom-5"
    >
      <Link
        href={CONCEPTS_INDEX_HREF}
        aria-current={current === null ? "page" : undefined}
        className="inline-flex min-h-11 items-center rounded-full px-3 text-text-secondary hover:text-foreground"
      >
        Preview
      </Link>
      {CONCEPTS.map((c) => {
        const on = c.id === current;
        return (
          <Link
            key={c.id}
            href={c.href}
            aria-current={on ? "page" : undefined}
            aria-label={`Concept ${c.letter}: ${c.name}`}
            className={cn(
              "inline-flex size-11 items-center justify-center rounded-full tabular-nums",
              on
                ? "bg-accent-soft text-accent-text"
                : "text-text-secondary hover:text-foreground",
            )}
          >
            {c.letter}
          </Link>
        );
      })}
    </nav>
  );
}

export function ConceptFrame({
  concept,
  header,
  children,
  className,
}: {
  /** The concept shown, or null on the index. */
  concept: ConceptId | null;
  header: HeaderShape;
  children: ReactNode;
  className?: string;
}) {
  return (
    <MotionRoot
      className={cn(
        "flex min-h-dvh flex-col bg-background text-foreground",
        className,
      )}
    >
      <SkipLink />
      <ConceptHeader shape={header} />
      <main
        id={MAIN_ID}
        data-concept={concept ?? "index"}
        className="flex-1 outline-none"
      >
        {children}
      </main>
      {/* Room under the footer so the fixed switcher never covers it. */}
      <div className="pb-16">
        <MarketingFooter />
      </div>
      <ConceptSwitcher current={concept} />
    </MotionRoot>
  );
}
