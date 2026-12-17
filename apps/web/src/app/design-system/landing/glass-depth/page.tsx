import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/layered/section-label";
import { CaptureCarousel } from "@/components/marketing/concepts/capture-carousel";
import { ConceptFrame } from "@/components/marketing/concepts/concept-frame";
import { ConceptPhotoBand } from "@/components/marketing/concepts/concept-photo-band";
import {
  BAND_BODY,
  BAND_TITLE,
  BODY,
  CONTAINER,
  GymLine,
  HeroTitle,
  HelpBrowse,
  Label,
  Paragraphs,
  PlanCards,
  PrivacyCard,
  SectionText,
  TITLE,
  reveal,
  step,
} from "@/components/marketing/concepts/parts";
import { ProgressionDemo } from "@/components/marketing/concepts/progression-demo";
import {
  DesktopShot,
  GlassPhoneShot,
  preloadShot,
} from "@/components/marketing/concepts/shots";
import { ModeCta } from "@/components/marketing/mode-cta";
import { ScreenshotFrame } from "@/components/marketing/screenshot-frame";
import { previewRoutesAllowed } from "@/lib/env/preview-routes";
import { buildProgressionDemo } from "@/lib/marketing/concepts/progression-demo";
import {
  EFFORT_BAND,
  FINAL_CTA,
  HERO,
  LANDING_SECTIONS,
  type LandingSection,
} from "@/lib/marketing/copy";
import { SHOTS, type ShotId } from "@/lib/marketing/screenshots";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Concept C · Glass & Depth · GainPeak",
  robots: { index: false, follow: false },
};

/**
 * Concept C — Glass & Depth (GainPeak 2.0 phase F, F2; concepts.md §4).
 * Atmosphere through layering: a floating glass capsule header, the hero's
 * real captures at three depths that flatten as the page scrolls (≤ 6°, a
 * scroll timeline, off under Reduce Motion), glass only on floating controls
 * and screenshot rims (opaque under Reduce Transparency), a capture that
 * overlaps the edge of a photograph, and a small native carousel of the
 * phone captures. Training data never sits on glass. The live order, words,
 * captures, photographs and calls to action. Not-found on a Production
 * build.
 */

const BREAK = 1024;

function Band({
  labelledBy,
  children,
  className,
}: {
  labelledBy: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section aria-labelledby={labelledBy} className={cn("relative", className)}>
      <div className={cn(CONTAINER, "py-16 md:py-28")}>{children}</div>
    </section>
  );
}

function Feature({
  section,
  media,
  flip = false,
  children,
  className,
  mediaClassName,
}: {
  section: LandingSection;
  media?: ReactNode;
  flip?: boolean;
  children?: ReactNode;
  className?: string;
  mediaClassName?: string;
}) {
  return (
    <Band labelledBy={section.id} className={className}>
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
            className={cn(
              "lg:col-span-7",
              flip && "lg:order-first",
              mediaClassName,
            )}
            {...reveal(1, "rise")}
          >
            {media}
          </div>
        ) : null}
      </div>
    </Band>
  );
}

function Phone({ shot }: { shot: ShotId }) {
  return (
    <div className="mx-auto w-full max-w-75">
      <GlassPhoneShot shot={shot} />
    </div>
  );
}

/** The hero's three depths: Spotlight behind, the desktop Today, the phone in front. */
function DepthHero() {
  preloadShot("today", "phone", `(max-width: ${BREAK - 1}px)`);
  preloadShot("today", "desktop", `(min-width: ${BREAK}px)`);
  return (
    <div className="w-full">
      <div className="mx-auto w-full max-w-75 lg:hidden">
        <div className="lc-depth">
          <GlassPhoneShot shot="today" priority />
        </div>
      </div>
      <div className="relative hidden pt-6 pb-16 lg:block">
        <div className="lc-depth relative">
          <div className="absolute top-0 -left-2 w-[30%] origin-bottom-left scale-[0.92]">
            <GlassPhoneShot
              shot="spotlight"
              alt={`${SHOTS.spotlight.alt} Behind the Today screen.`}
            />
          </div>
          <div className="relative ml-auto w-[84%]">
            <DesktopShot shot="today" glass priority />
          </div>
          <div className="absolute right-2 -bottom-16 w-[30%]">
            <GlassPhoneShot
              shot="today"
              alt={`${SHOTS.today.alt} The same screen at phone width.`}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const CAROUSEL: readonly ShotId[] = ["today", "workout", "help", "profile"];

export default function GlassDepthConcept() {
  if (!previewRoutesAllowed()) notFound();
  const s = LANDING_SECTIONS;
  const demo = buildProgressionDemo();

  return (
    <ConceptFrame concept="c" header="capsule">
      {/* The capsule header floats over the hero's wash: pull the hero up. */}
      <section
        aria-labelledby="hero"
        className="-mt-13 bg-[radial-gradient(80%_60%_at_50%_0%,var(--color-canvas-wash),transparent_70%)] pt-16 md:pt-17"
      >
        <div
          className={cn(
            CONTAINER,
            "grid items-center gap-10 py-12 md:py-24 lg:grid-cols-12 lg:gap-12",
          )}
        >
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="lc-rise" style={step(0)}>
              <SectionLabel as="p">{HERO.label}</SectionLabel>
            </div>
            <HeroTitle />
            <p className={cn(BODY, "lc-rise")} style={step(3)}>
              {HERO.body}
            </p>
            <div className="lc-rise" style={step(4)}>
              <ModeCta placement="hero" />
            </div>
          </div>
          <figure className="flex flex-col items-center gap-2.5 lg:col-span-7">
            <DepthHero />
            <figcaption className="text-[13px] leading-[18px] text-text-secondary">
              {HERO.caption}
            </figcaption>
          </figure>
        </div>
      </section>

      <Feature section={s.today} media={<Phone shot="spotlight" />} />

      <Feature section={s.call} flip media={<Phone shot="exercise" />}>
        <ProgressionDemo data={demo} variant="glass" className="mt-2" />
      </Feature>

      <ConceptPhotoBand
        slot="effort"
        labelledBy={EFFORT_BAND.id}
        contentClassName="lg:pb-48"
      >
        <div className="flex flex-col gap-3.5">
          <h2 id={EFFORT_BAND.id} className={BAND_TITLE} {...reveal(0)}>
            {EFFORT_BAND.title}
          </h2>
          <p className={BAND_BODY} {...reveal(1)}>
            {EFFORT_BAND.body}
          </p>
        </div>
      </ConceptPhotoBand>

      {/* The Log's capture rises over the bottom of the photograph (wide
          screens), product in front of the photography. */}
      <Feature
        section={s.log}
        className="z-10"
        mediaClassName="lg:-mt-56"
        media={
          <div className="relative w-full pb-18 lg:pb-14">
            <div className="w-full lg:w-[92%]">
              <DesktopShot shot="history" glass className="max-lg:hidden" />
            </div>
            <div className="mx-auto w-full max-w-75 lg:absolute lg:right-0 lg:bottom-0 lg:w-[36%] lg:max-w-none">
              <GlassPhoneShot shot="workout" />
            </div>
          </div>
        }
      />

      <Feature section={s.gyms}>
        <GymLine />
      </Feature>

      <Feature section={s.friends} flip media={<Phone shot="profile" />}>
        <PrivacyCard />
      </Feature>

      <Feature section={s.help} media={<Phone shot="help" />}>
        <HelpBrowse />
      </Feature>

      <ConceptPhotoBand slot="boundary" labelledBy={s.boundary.id}>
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
      </ConceptPhotoBand>

      <Band labelledBy={s.plans.id}>
        <div className="flex flex-col gap-6">
          <SectionText section={s.plans} />
          <PlanCards staggerFrom={1} />
        </div>
      </Band>

      {/* Where it runs, with a small carousel of the phone captures. */}
      <section aria-labelledby={s.platforms.id} className="pb-20 md:pb-28">
        <div className={cn(CONTAINER, "py-16 md:pt-28 md:pb-12")}>
          <SectionText section={s.platforms} />
        </div>
        <div className="mx-auto w-full max-w-300" {...reveal(0, "rise")}>
          <CaptureCarousel label="Phone screens from a demo account">
            {CAROUSEL.map((shot) => (
              <div
                key={shot}
                className="w-[72%] shrink-0 sm:w-[44%] lg:w-[27%]"
              >
                <ScreenshotFrame shot={shot} form="phone" />
              </div>
            ))}
          </CaptureCarousel>
        </div>
      </section>

      <ConceptPhotoBand slot="closing" labelledBy="get-started">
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
      </ConceptPhotoBand>
    </ConceptFrame>
  );
}
