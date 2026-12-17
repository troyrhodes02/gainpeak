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

/**
 * The lockup, or the mark alone where the actions need the room: below
 * 360 px in the bars (as the live header), and below 390 px in C's capsule,
 * whose insets leave 16 px less, so both actions fit at 360–389 px.
 */
function Lockup({ narrow }: { narrow: boolean }) {
  return (
    <Link href="/" className="shrink-0 rounded-md">
      <GainPeakLockup
        size="md"
        className={narrow ? "max-[389px]:hidden" : "max-[359px]:hidden"}
      />
      <GainPeakLockup
        size="md"
        markOnly
        className={
          narrow
            ? "hidden max-[389px]:inline-flex"
            : "hidden max-[359px]:inline-flex"
        }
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
        shape === "capsule" && "h-13 gap-3 px-3 md:px-4 lg:px-5",
      )}
    >
      <Lockup narrow={shape === "capsule"} />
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

/**
 * The preview switcher: which concept this is, and a hop to the others. An
 * opaque surface (not glass), so its text keeps AA contrast over the photo
 * bands. On phones it sits in the page's flow above the footer, so it can
 * never cover the demo's picker or the carousel's controls; from md up it
 * floats in the corner, with room left under the footer.
 */
function ConceptSwitcher({ current }: { current: ConceptId | null }) {
  const name = `Concept previews: ${CONCEPTS.map((c) => `${c.letter} ${c.name}`).join(", ")}`;
  return (
    <nav
      aria-label={name}
      className="layered-float mx-auto my-6 flex w-fit items-center gap-0.5 rounded-full bg-surface-raised p-1 text-[13px] font-medium md:fixed md:right-5 md:bottom-5 md:z-30 md:my-0"
    >
      <Link
        href={CONCEPTS_INDEX_HREF}
        aria-current={current === null ? "page" : undefined}
        className={cn(
          "inline-flex min-h-11 items-center rounded-full px-3",
          current === null
            ? "bg-accent-soft text-accent-text"
            : "text-foreground hover:text-accent-text",
        )}
      >
        All previews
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
                : "text-foreground hover:text-accent-text",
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
      <ConceptSwitcher current={concept} />
      {/* Room under the footer (md+) so the floating switcher never covers it. */}
      <div className="md:pb-16">
        <MarketingFooter />
      </div>
    </MotionRoot>
  );
}
