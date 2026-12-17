import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import {
  Check,
  ChevronRight,
  CircleQuestionMark,
  Lock,
  MapPin,
  Sparkles,
} from "lucide-react";
import { SectionLabel } from "@/components/layered/section-label";
import { Tag } from "@/components/layered/tag";
import { Button } from "@/components/ui/button";
import {
  NotOnSaleBadge,
  ProAvailability,
} from "@/components/marketing/availability";
import { HelpLink } from "@/components/marketing/help-link";
import {
  FREE_FEATURES,
  GYM_LINE,
  HELP_BROWSE,
  HERO,
  LANDING_NOT_ON_SALE,
  LANDING_PLANS,
  PRIVACY_LINE,
  PRO_FEATURES,
  type LandingSection,
} from "@/lib/marketing/copy";
import { cn } from "@/lib/utils";

/**
 * The landing's building blocks for the concept previews (GainPeak 2.0 phase
 * F, F2): the live page's pieces (`app/(marketing)/welcome/page.tsx`) with
 * the same words from `lib/marketing/copy.ts`, the same Help links, and the
 * server-resolved availability, so a concept can change only layout and
 * motion, never what the page says. The live page is unchanged.
 */

export const CONTAINER = "mx-auto w-full max-w-300 px-4 md:px-6 lg:px-8";
export const BODY = "text-[17px] leading-[26px] text-text-secondary";
export const TITLE =
  "text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-foreground";
export const BAND_TITLE =
  "text-[28px] leading-[34px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[42px] md:tracking-[-0.03em]";
export const BAND_BODY = "text-[17px] leading-[26px] text-foreground";

/** A stagger step for `data-lc-reveal` and `.lc-rise` (concepts.css). */
export function step(i: number): CSSProperties {
  return { "--i": i } as CSSProperties;
}

/** Reveal props: a one-time settle, optionally from a side or as a rise. */
export function reveal(
  i = 0,
  kind: "fade" | "rise" | "from-start" | "from-end" = "fade",
) {
  return {
    "data-lc-reveal": kind === "fade" ? "" : kind,
    style: step(i),
  } as const;
}

export function ProChip({ decorative = false }: { decorative?: boolean }) {
  return (
    <span aria-hidden={decorative || undefined} className="inline-flex">
      <Tag tone="accent" icon={<Sparkles aria-hidden strokeWidth={2} />}>
        Pro
      </Tag>
    </span>
  );
}

export function Label({ section }: { section: LandingSection }) {
  return (
    <div className="flex items-center gap-2">
      <SectionLabel as="p">{section.label}</SectionLabel>
      {section.pro ? <ProChip /> : null}
    </div>
  );
}

export function Paragraphs({
  items,
  className = BODY,
}: {
  items: readonly string[];
  className?: string;
}) {
  return (
    <>
      {items.map((p) => (
        <p key={p} className={className}>
          {p}
        </p>
      ))}
    </>
  );
}

/** The hero title, its first sentence in text and the rest in textSecondary. */
export function HeroTitle({
  className,
  animate = true,
}: {
  className?: string;
  animate?: boolean;
}) {
  const [titleA, ...titleRest] = HERO.title.split(/(?<=\.)\s+/);
  return (
    <h1
      id="hero"
      className={cn(
        "text-[36px] leading-[42px] font-semibold tracking-[-0.03em] lg:text-[48px] lg:leading-[56px]",
        className,
      )}
    >
      <span
        className={cn("block text-foreground", animate && "lc-rise")}
        style={step(1)}
      >
        {titleA}
      </span>
      {titleRest.length > 0 ? (
        <span
          className={cn("block text-text-secondary", animate && "lc-rise")}
          style={step(2)}
        >
          {titleRest.join(" ")}
        </span>
      ) : null}
    </h1>
  );
}

/** A section's label, title, words, extra content and Help link. */
export function SectionText({
  section,
  children,
  stagger = true,
  className,
}: {
  section: LandingSection;
  children?: ReactNode;
  stagger?: boolean;
  className?: string;
}) {
  const r = (i: number) => (stagger ? reveal(i) : {});
  return (
    <div className={cn("flex max-w-130 flex-col gap-3.5", className)}>
      <div {...r(0)}>
        <Label section={section} />
      </div>
      <h2 id={section.id} className={TITLE} {...r(1)}>
        {section.title}
      </h2>
      <div className="flex flex-col gap-3.5" {...r(2)}>
        <Paragraphs items={section.paragraphs} />
      </div>
      {children ? (
        <div className="flex flex-col gap-3.5" {...r(3)}>
          {children}
        </div>
      ) : null}
      {section.help ? (
        <div {...r(4)}>
          <HelpLink article={section.help.article} label={section.help.label} />
        </div>
      ) : null}
    </div>
  );
}

/** The Per gym line: the workout card's own words (RD-D-16). */
export function GymLine() {
  return (
    <p className="flex items-center gap-2 text-sm leading-5 text-text-secondary">
      <MapPin aria-hidden strokeWidth={2} className="size-4 shrink-0" />
      {GYM_LINE}
    </p>
  );
}

/** The Friends section's privacy line (RD-D-14), always a solid card. */
export function PrivacyCard() {
  return (
    <div className="layered-card flex gap-3 rounded-panel p-4">
      <Lock
        aria-hidden
        strokeWidth={1.75}
        className="mt-0.5 size-5 shrink-0 text-foreground"
      />
      <div className="flex flex-col gap-1.5">
        <p className="text-[15px] leading-[21px] font-medium text-foreground">
          {PRIVACY_LINE.title}
        </p>
        <p className="text-sm leading-5 text-text-secondary">
          {PRIVACY_LINE.body}
        </p>
      </div>
    </div>
  );
}

/** The Help section's "Browse Help & guides" button. */
export function HelpBrowse() {
  return (
    <Button asChild variant="secondary" className="self-start">
      <Link href="/help">
        <CircleQuestionMark
          aria-hidden
          strokeWidth={1.75}
          className="size-5!"
        />
        {HELP_BROWSE}
      </Link>
    </Button>
  );
}

function FeatureList({
  items,
  pro = false,
}: {
  items: readonly string[];
  pro?: boolean;
}) {
  return (
    <ul className="mt-5 flex flex-col gap-2.5">
      {items.map((f) => (
        <li
          key={f}
          className="flex gap-2.5 text-[15px] leading-[21px] text-foreground"
        >
          <Check
            aria-hidden
            strokeWidth={2}
            className={cn(
              "mt-0.5 size-4 shrink-0",
              pro ? "text-accent-text" : "text-text-secondary",
            )}
          />
          {f}
        </li>
      ))}
    </ul>
  );
}

/**
 * The two plan cards: the shared Free list, Pro as Everything in Free plus
 * the capability lines, the server-resolved availability, and See pricing.
 * Always solid cards (training facts never sit on glass).
 */
export function PlanCards({
  staggerFrom = 0,
  className,
}: {
  staggerFrom?: number;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-6", className)}>
      <div className="grid gap-4 md:grid-cols-2">
        <div {...reveal(staggerFrom, "rise")}>
          <div className="layered-card h-full rounded-card p-6">
            <h3 className="text-[22px] leading-7 font-semibold tracking-[-0.02em]">
              Free
            </h3>
            <p className="mt-2 text-sm leading-5 text-text-secondary">
              {LANDING_PLANS.freeNote}
            </p>
            <FeatureList items={FREE_FEATURES} />
          </div>
        </div>
        <div {...reveal(staggerFrom + 1, "rise")}>
          <div className="layered-card h-full rounded-card p-6 ring-1 ring-accent-edge">
            <h3 className="flex items-center gap-2 text-[22px] leading-7 font-semibold tracking-[-0.02em]">
              Pro
              <ProChip decorative />
            </h3>
            <ProAvailability
              notOnSale={
                <div className="mt-3 space-y-1.5">
                  <NotOnSaleBadge />
                  <p className="text-sm leading-5 text-text-secondary">
                    {LANDING_NOT_ON_SALE}
                  </p>
                </div>
              }
            />
            <FeatureList items={PRO_FEATURES} pro />
          </div>
        </div>
      </div>
      <Button asChild variant="link" className="h-11 self-start px-1">
        <Link href="/pricing">
          {LANDING_PLANS.seePricing}
          <ChevronRight aria-hidden strokeWidth={2} />
        </Link>
      </Button>
    </div>
  );
}
