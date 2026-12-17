import Link from "next/link";
import type { ReactNode } from "react";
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
import { ModeCta } from "@/components/marketing/mode-cta";
import { PhotoBand } from "@/components/marketing/photo-band";
import { Reveal } from "@/components/marketing/reveal";
import {
  PhoneShot,
  ScreenshotPair,
  ScreenshotSwitch,
} from "@/components/marketing/screenshot-frame";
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
 * The landing page (Overload 2.0 D, design §5; spec §8.4; the preview is its
 * visual contract, RD-D-6). Layered and product-led: real captures of the
 * demo account (spec §9) beside words from `lib/marketing/copy.ts`, each tied
 * to the claim ledger (spec §7). The order is design §5.12 with GainPeak
 * 2.0 E7's effort band: hero, today, call, effort, log, gyms, friends, help,
 * boundary, plans, platforms, get-started.
 *
 * A server component. The calls to action (`ModeCta`) and the Pro card's
 * availability (`ProAvailability`) resolve on the server per request and
 * stream behind skeletons. Photography only in E7's three decorative bands
 * (`PhotoBand`: effort, boundary, the closing call to action; RD-E-31), never
 * in the hero or beside a feature; no drawn panels, no invented data, no
 * price (RD-D-15), no glow (OD-15), no hover lift; the only motion is the
 * one-time `Reveal`, which Reduce Motion removes. The hero's wash is the
 * `canvasWash` token.
 */

const CONTAINER = "mx-auto w-full max-w-300 px-4 md:px-6 lg:px-8";
const BODY = "text-[17px] leading-[26px] text-text-secondary";
const TITLE =
  "text-[28px] leading-[34px] font-semibold tracking-[-0.02em] text-foreground";
/** Body words over a photo band: the band's (dark) foreground (design.md §9). */
const BAND_BODY = "text-[17px] leading-[26px] text-foreground";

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

/** A section on the canvas, separated by a top hairline (design §4). */
function Band({
  labelledBy,
  children,
}: {
  labelledBy: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={labelledBy} className="border-t border-edge">
      <div className={cn(CONTAINER, "py-16 md:py-24")}>{children}</div>
    </section>
  );
}

/**
 * A feature section: the label, the title, the words and the Help link, with
 * the media beside them at 1024+ (alternating sides with `flip`) and under
 * them below it (design §10).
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
  const id = section.id;
  return (
    <Band labelledBy={id}>
      <div
        className={cn(
          "grid items-center gap-8",
          media && "lg:grid-cols-12 lg:gap-12",
        )}
      >
        <Reveal className={cn(media && "lg:col-span-5")}>
          <div className="flex max-w-130 flex-col gap-3.5">
            <Label section={section} />
            <h2 id={id} className={TITLE}>
              {section.title}
            </h2>
            <Paragraphs items={section.paragraphs} />
            {children}
            {section.help ? (
              <HelpLink
                article={section.help.article}
                label={section.help.label}
              />
            ) : null}
          </div>
        </Reveal>
        {media ? (
          <Reveal className={cn("lg:col-span-7", flip && "lg:order-first")}>
            {media}
          </Reveal>
        ) : null}
      </div>
    </Band>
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

  return (
    <>
      {/* ── 5.1 Hero ────────────────────────────────────────────────── */}
      <section
        aria-labelledby="hero"
        className="bg-[radial-gradient(80%_60%_at_50%_0%,var(--color-canvas-wash),transparent_70%)]"
      >
        <div
          className={cn(
            CONTAINER,
            "grid items-center gap-10 py-12 md:py-24 lg:grid-cols-12 lg:gap-12",
          )}
        >
          <div className="flex flex-col gap-5 lg:col-span-5">
            <SectionLabel as="p">{HERO.label}</SectionLabel>
            <h1
              id="hero"
              className="text-[36px] leading-[42px] font-semibold tracking-[-0.03em] lg:text-[48px] lg:leading-[56px]"
            >
              <span className="block text-foreground">{titleA}</span>
              {titleRest.length > 0 ? (
                <span className="block text-text-secondary">
                  {titleRest.join(" ")}
                </span>
              ) : null}
            </h1>
            <p className={BODY}>{HERO.body}</p>
            <ModeCta placement="hero" />
          </div>
          <figure className="flex flex-col items-center gap-2.5 lg:col-span-7">
            <ScreenshotPair desktop="today" phone="today" from="md" priority />
            <figcaption className="text-[13px] leading-[18px] text-text-secondary">
              {HERO.caption}
            </figcaption>
          </figure>
        </div>
      </section>

      {/* ── 5.2 Today in one look ───────────────────────────────────── */}
      <Feature section={s.today} media={<PhoneShot shot="spotlight" />} />

      {/* ── 5.3 The call (Pro) ──────────────────────────────────────── */}
      <Feature
        section={s.call}
        flip
        media={<ScreenshotSwitch shot="exercise" from="lg" />}
      />

      {/* ── E7 The effort band (RD-E-31) ──────────────────────────────── */}
      <PhotoBand slot="effort" labelledBy={EFFORT_BAND.id}>
        <Reveal>
          <div className="flex flex-col gap-3.5">
            <h2
              id={EFFORT_BAND.id}
              className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[42px] md:tracking-[-0.03em]"
            >
              {EFFORT_BAND.title}
            </h2>
            <p className={BAND_BODY}>{EFFORT_BAND.body}</p>
          </div>
        </Reveal>
      </PhotoBand>

      {/* ── 5.4 The log ─────────────────────────────────────────────── */}
      <Feature
        section={s.log}
        media={<ScreenshotPair desktop="history" phone="workout" from="lg" />}
      />

      {/* ── 5.5 Per gym: no image, the workout card's own line (RD-D-16) */}
      <Feature section={s.gyms}>
        <p className="flex items-center gap-2 text-sm leading-5 text-text-secondary">
          <MapPin aria-hidden strokeWidth={2} className="size-4 shrink-0" />
          {GYM_LINE}
        </p>
      </Feature>

      {/* ── 5.6 Friends, with the privacy line (RD-D-14) ────────────── */}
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

      {/* ── 5.7 Help built in ───────────────────────────────────────── */}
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

      {/* ── 5.8 The boundary, over its photo band (E7, RD-E-31) ──────── */}
      <PhotoBand slot="boundary" labelledBy={s.boundary.id}>
        <Reveal>
          <div className="flex flex-col gap-3.5">
            <Label section={s.boundary} />
            <h2 id={s.boundary.id} className={TITLE}>
              {s.boundary.title}
            </h2>
            <Paragraphs items={s.boundary.paragraphs} className={BAND_BODY} />
          </div>
        </Reveal>
      </PhotoBand>

      {/* ── 5.9 Plans: the shared lists, no price (RD-D-15, RD-D-17) ── */}
      <Band labelledBy={s.plans.id}>
        <div className="flex flex-col gap-6">
          <Reveal>
            <div className="flex max-w-130 flex-col gap-3.5">
              <Label section={s.plans} />
              <h2 id={s.plans.id} className={TITLE}>
                {s.plans.title}
              </h2>
              <Paragraphs items={s.plans.paragraphs} />
            </div>
          </Reveal>
          <div className="grid gap-4 md:grid-cols-2">
            <Reveal>
              <div className="layered-card h-full rounded-card p-6">
                <h3 className="text-[22px] leading-7 font-semibold tracking-[-0.02em]">
                  Free
                </h3>
                <p className="mt-2 text-sm leading-5 text-text-secondary">
                  {LANDING_PLANS.freeNote}
                </p>
                <FeatureList items={FREE_FEATURES} />
              </div>
            </Reveal>
            <Reveal>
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
            </Reveal>
          </div>
          <Button asChild variant="link" className="h-11 self-start px-1">
            <Link href="/pricing">
              {LANDING_PLANS.seePricing}
              <ChevronRight aria-hidden strokeWidth={2} />
            </Link>
          </Button>
        </div>
      </Band>

      {/* ── 5.10 Where it runs (RD-D-12, RD-D-13) ───────────────────── */}
      <Feature section={s.platforms} />

      {/* ── 5.11 Closing call to action, over its photo band (E7) ────── */}
      <PhotoBand slot="closing" labelledBy="get-started">
        <Reveal>
          <div className="flex flex-col gap-4">
            <SectionLabel as="p">{FINAL_CTA.label}</SectionLabel>
            <h2
              id="get-started"
              className="text-[28px] leading-[34px] font-semibold tracking-[-0.02em] md:text-[36px] md:leading-[42px] md:tracking-[-0.03em]"
            >
              {FINAL_CTA.title}
            </h2>
            <p className={BAND_BODY}>{FINAL_CTA.body}</p>
            <ModeCta placement="hero" onPhoto />
          </div>
        </Reveal>
      </PhotoBand>
    </>
  );
}
