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
import { LandingMotion } from "@/components/marketing/landing-motion";
import { ModeCta } from "@/components/marketing/mode-cta";
import { PhotoBand } from "@/components/marketing/photo-band";
import { ProgressionDemo } from "@/components/marketing/progression-demo";
import {
  PhoneShot,
  ScreenshotPair,
  ScreenshotSwitch,
} from "@/components/marketing/screenshot-frame";
import { buildProgressionDemo } from "@/lib/marketing/progression-demo";
import { publicPageMetadata, SITE_DESCRIPTION } from "@/lib/marketing/site";
import {
  EFFORT_BAND,
  FINAL_CTA,
  FREE_FEATURES,
  GYM_LINE,
  HELP_BROWSE,
  HERO,
  LANDING_NOT_ON_SALE,
  LANDING_PLANS,
  LANDING_SECTIONS,
  PRIVACY_LINE,
  PRO_FEATURES,
  type LandingSection,
} from "@/lib/marketing/copy";
import { cn } from "@/lib/utils";

export const metadata = publicPageMetadata({
  path: "/",
  title: "GainPeak — know whether to progress, hold, or deload",
  description: SITE_DESCRIPTION,
});

/**
 * The landing page (Overload 2.0 D, design §5; spec §8.4; GainPeak 2.0 E7
 * photo bands; GainPeak 2.0 F3, the owner-approved hybrid, design.md §4 and
 * spec RD-F-30 on). Product-led: real captures of the demo account (D spec
 * §9) beside words from `lib/marketing/copy.ts`, each tied to the claim
 * ledger (D spec §7). The order is design §5.12 with E7's effort band: hero,
 * today, call, effort, log, gyms, friends, help, boundary, plans, platforms,
 * get-started.
 *
 * F3 (Cinematic Flow with the progression demo):
 * - Each section after the hero is a sheet that settles over the one above
 *   with a large, gentle curve, alternating canvas and surface; the three
 *   photo bands are dark sheets the next section curves back over. Layout,
 *   not animation, so it holds under Reduce Motion.
 * - The call carries LANDING-02, the progression demo, computed on the
 *   server by the real engine on labelled sample numbers, with the live
 *   Exercise capture.
 * - Motion is one-time and quiet (marketing.css, scoped under `.landing`):
 *   the hero's words rise and its capture settles on first paint (CSS); each
 *   section's words and captures settle as they arrive (LandingMotion, one
 *   observer, armed only after hydration so nothing is hidden without
 *   JavaScript); each band's photograph eases from a slight zoom on a scroll
 *   timeline where supported. All of it is off under Reduce Motion.
 *
 * A server component. The calls to action (`ModeCta`) and the Pro card's
 * availability (`ProAvailability`) resolve on the server per request and
 * stream behind skeletons. Photography only in the three decorative bands,
 * never in the hero or beside a feature; no drawn panels, no invented data,
 * no price (RD-D-15), no glow (OD-15), no hover lift. The hero's wash is the
 * `canvasWash` token and runs up behind the floating header capsule.
 */

const CONTAINER = "mx-auto w-full max-w-300 px-4 md:px-6 lg:px-8";
const BODY = "text-[17px] leading-[26px] text-text-secondary";
const TITLE =
  "text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-foreground";
const BAND_TITLE =
  "text-[28px] leading-[34px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[42px] md:tracking-[-0.03em]";
/** Body words over a photo band: the band's (dark) foreground (design.md §9). */
const BAND_BODY = "text-[17px] leading-[26px] text-foreground";

/** A sheet's curved top: it overlaps the sheet above by its own radius. */
const CURVE = "relative -mt-10 rounded-t-[40px] md:-mt-16 md:rounded-t-[64px]";
/** Room under a band for the next sheet's overlap, from 768 px. */
const BAND_ROOM = "md:pb-36";

/** A stagger step for `data-reveal` and `.landing-rise` (marketing.css). */
function step(i: number): CSSProperties {
  return { "--i": i } as CSSProperties;
}

/** A one-time settle as the element arrives: a fade and rise, or a rise. */
function reveal(i = 0, kind: "fade" | "rise" = "fade") {
  return {
    "data-reveal": kind === "fade" ? "" : kind,
    style: step(i),
  } as const;
}

/**
 * The Pro chip. Beside a section label it is read ("The call, Pro"); inside
 * the Pro plan's heading it repeats the heading's word, so it is hidden from
 * assistive technology there and the heading reads "Pro" once (RD-D-94).
 */
function ProChip({ decorative = false }: { decorative?: boolean }) {
  return (
    <span aria-hidden={decorative || undefined} className="inline-flex">
      <Tag tone="accent" icon={<Sparkles aria-hidden strokeWidth={2} />}>
        Pro
      </Tag>
    </span>
  );
}

function Label({ section }: { section: LandingSection }) {
  return (
    <div className="flex items-center gap-2">
      <SectionLabel as="p">{section.label}</SectionLabel>
      {section.pro ? <ProChip /> : null}
    </div>
  );
}

function Paragraphs({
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

/** A section sheet: canvas or surface, stacked over the one above. */
function Sheet({
  labelledBy,
  tone,
  z,
  children,
}: {
  labelledBy: string;
  tone: "canvas" | "surface";
  z: number;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(
        CURVE,
        "shadow-[0_-1px_0_var(--edge)]",
        tone === "surface" ? "bg-surface" : "bg-canvas",
      )}
      style={{ zIndex: z }}
    >
      <div className={cn(CONTAINER, "pt-20 pb-24 md:pt-28 md:pb-32")}>
        {children}
      </div>
    </section>
  );
}

/** The label, the title, the words and the Help link, settling in turn. */
function SectionText({
  section,
  children,
  className,
}: {
  section: LandingSection;
  children?: ReactNode;
  className?: string;
}) {
  const id = section.id;
  return (
    <div className={cn("flex max-w-130 flex-col gap-3.5", className)}>
      <div {...reveal(0)}>
        <Label section={section} />
      </div>
      <h2 id={id} className={TITLE} {...reveal(1)}>
        {section.title}
      </h2>
      <div className="flex flex-col gap-3.5" {...reveal(2)}>
        <Paragraphs items={section.paragraphs} />
        {children}
        {section.help ? (
          <HelpLink article={section.help.article} label={section.help.label} />
        ) : null}
      </div>
    </div>
  );
}

/**
 * A feature: the section's words, with the media beside them at 1024+
 * (alternating sides with `flip`) and under them below it (design §10).
 */
function Feature({
  section,
  media,
  flip = false,
  children,
}: {
  section: LandingSection;
  media?: ReactNode;
  flip?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid items-center gap-10",
        media && "lg:grid-cols-12 lg:gap-12",
      )}
    >
      <SectionText section={section} className={cn(media && "lg:col-span-5")}>
        {children}
      </SectionText>
      {media ? (
        <div
          className={cn("lg:col-span-7", flip && "lg:order-first")}
          {...reveal(2, "rise")}
        >
          {media}
        </div>
      ) : null}
    </div>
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

export default function LandingPage() {
  const s = LANDING_SECTIONS;
  const [titleA, ...titleRest] = HERO.title.split(/(?<=\.)\s+/);
  const demo = buildProgressionDemo();

  return (
    <LandingMotion>
      {/* ── 5.1 Hero: its words rise, its capture settles (first paint) ── */}
      <section
        aria-labelledby="hero"
        className="relative z-0 -mt-16 bg-[radial-gradient(80%_60%_at_50%_0%,var(--color-canvas-wash),transparent_70%)] pt-16 pb-16 md:-mt-17 md:pt-17"
      >
        <div
          className={cn(
            CONTAINER,
            "grid items-center gap-10 py-12 md:py-24 lg:grid-cols-12 lg:gap-12",
          )}
        >
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="landing-rise" style={step(0)}>
              <SectionLabel as="p">{HERO.label}</SectionLabel>
            </div>
            <h1
              id="hero"
              className="text-[36px] leading-[42px] font-semibold tracking-[-0.03em] lg:text-[48px] lg:leading-[56px]"
            >
              <span
                className="landing-rise block text-foreground"
                style={step(1)}
              >
                {titleA}
              </span>
              {titleRest.length > 0 ? (
                <span
                  className="landing-rise block text-text-secondary"
                  style={step(2)}
                >
                  {titleRest.join(" ")}
                </span>
              ) : null}
            </h1>
            <p className={cn(BODY, "landing-rise")} style={step(3)}>
              {HERO.body}
            </p>
            <div className="landing-rise" style={step(4)}>
              <ModeCta placement="hero" />
            </div>
          </div>
          <figure className="flex flex-col items-center gap-2.5 lg:col-span-7">
            <div className="landing-settle w-full">
              <ScreenshotPair
                desktop="today"
                phone="today"
                from="md"
                priority
              />
            </div>
            <figcaption className="text-[13px] leading-[18px] text-text-secondary">
              {HERO.caption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ── 5.2 Today in one look ───────────────────────────────────── */}
      <Sheet labelledBy={s.today.id} tone="surface" z={1}>
        <Feature section={s.today} media={<PhoneShot shot="spotlight" />} />
      </Sheet>

      {/* ── 5.3 The call (Pro): the Exercise capture beside the words, the
          progression demo under them (RD-F-38, RD-F-39). Reading order is
          words, demo, capture; phones show it in that order, and from
          1024 px the capture sits left of the words with the demo full
          width below. */}
      <Sheet labelledBy={s.call.id} tone="canvas" z={2}>
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <SectionText section={s.call} className="lg:order-2 lg:col-span-5" />
          <div
            className="layered-card rounded-sheet p-4 md:p-6 lg:order-3 lg:col-span-12"
            {...reveal(1, "rise")}
          >
            <ProgressionDemo data={demo} />
          </div>
          <div className="lg:order-1 lg:col-span-7" {...reveal(2, "rise")}>
            <ScreenshotSwitch shot="exercise" from="lg" />
          </div>
        </div>
      </Sheet>

      {/* ── E7 The effort band: a dark sheet over the call (RD-E-31) ──── */}
      <PhotoBand
        slot="effort"
        labelledBy={EFFORT_BAND.id}
        className={cn(CURVE, "z-3")}
        photoClassName="landing-band-photo"
        contentClassName={BAND_ROOM}
      >
        <div className="flex flex-col gap-3.5">
          <h2 id={EFFORT_BAND.id} className={BAND_TITLE} {...reveal(0)}>
            {EFFORT_BAND.title}
          </h2>
          <p className={BAND_BODY} {...reveal(1)}>
            {EFFORT_BAND.body}
          </p>
        </div>
      </PhotoBand>

      {/* ── 5.4 The log curves back over the photograph ─────────────── */}
      <Sheet labelledBy={s.log.id} tone="canvas" z={4}>
        <Feature
          section={s.log}
          media={<ScreenshotPair desktop="history" phone="workout" from="lg" />}
        />
      </Sheet>

      {/* ── 5.5 Per gym: no image, the workout card's own line (RD-D-16) */}
      <Sheet labelledBy={s.gyms.id} tone="surface" z={5}>
        <Feature section={s.gyms}>
          <p className="flex items-center gap-2 text-sm leading-5 text-text-secondary">
            <MapPin aria-hidden strokeWidth={2} className="size-4 shrink-0" />
            {GYM_LINE}
          </p>
        </Feature>
      </Sheet>

      {/* ── 5.6 Friends, with the privacy line (RD-D-14) ────────────── */}
      <Sheet labelledBy={s.friends.id} tone="canvas" z={6}>
        <Feature section={s.friends} flip media={<PhoneShot shot="profile" />}>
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
        </Feature>
      </Sheet>

      {/* ── 5.7 Help built in ───────────────────────────────────────── */}
      <Sheet labelledBy={s.help.id} tone="surface" z={7}>
        <Feature section={s.help} media={<PhoneShot shot="help" />}>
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
        </Feature>
      </Sheet>

      {/* ── 5.8 The boundary, over its photo band (E7, RD-E-31) ──────── */}
      <PhotoBand
        slot="boundary"
        labelledBy={s.boundary.id}
        className={cn(CURVE, "z-8")}
        photoClassName="landing-band-photo"
        contentClassName={BAND_ROOM}
      >
        <div className="flex flex-col gap-3.5">
          <div {...reveal(0)}>
            <Label section={s.boundary} />
          </div>
          <h2 id={s.boundary.id} className={TITLE} {...reveal(1)}>
            {s.boundary.title}
          </h2>
          <div className="flex flex-col gap-3.5" {...reveal(2)}>
            <Paragraphs items={s.boundary.paragraphs} className={BAND_BODY} />
          </div>
        </div>
      </PhotoBand>

      {/* ── 5.9 Plans: the shared lists, no price (RD-D-15, RD-D-17) ── */}
      <Sheet labelledBy={s.plans.id} tone="canvas" z={9}>
        <div className="flex flex-col gap-6">
          <SectionText section={s.plans} />
          <div className="grid gap-4 md:grid-cols-2">
            <div {...reveal(1, "rise")}>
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
            <div {...reveal(2, "rise")}>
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
      </Sheet>

      {/* ── 5.10 Where it runs (RD-D-12, RD-D-13) ───────────────────── */}
      <Sheet labelledBy={s.platforms.id} tone="surface" z={10}>
        <Feature section={s.platforms} />
      </Sheet>

      {/* ── 5.11 Closing call to action, over its photo band (E7) ────── */}
      <PhotoBand
        slot="closing"
        labelledBy="get-started"
        className={cn(CURVE, "z-11")}
        photoClassName="landing-band-photo"
      >
        <div className="flex flex-col gap-4">
          <div {...reveal(0)}>
            <SectionLabel as="p">{FINAL_CTA.label}</SectionLabel>
          </div>
          <h2 id="get-started" className={BAND_TITLE} {...reveal(1)}>
            {FINAL_CTA.title}
          </h2>
          <p className={BAND_BODY} {...reveal(2)}>
            {FINAL_CTA.body}
          </p>
          <div {...reveal(3)}>
            <ModeCta placement="hero" onPhoto />
          </div>
        </div>
      </PhotoBand>
    </LandingMotion>
  );
}
