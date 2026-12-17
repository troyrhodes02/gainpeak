import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/layered/section-label";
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
import { ModeCta } from "@/components/marketing/mode-cta";
import {
  PhoneShot,
  ScreenshotPair,
  ScreenshotSwitch,
} from "@/components/marketing/screenshot-frame";
import { previewRoutesAllowed } from "@/lib/env/preview-routes";
import { buildProgressionDemo } from "@/lib/marketing/concepts/progression-demo";
import {
  EFFORT_BAND,
  FINAL_CTA,
  HERO,
  LANDING_SECTIONS,
  type LandingSection,
} from "@/lib/marketing/copy";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Concept A · Cinematic Flow · GainPeak",
  robots: { index: false, follow: false },
};

/**
 * Concept A — Cinematic Flow (GainPeak 2.0 phase F, F2; concepts.md §2).
 * The live landing's sections, words, captures, photographs and calls to
 * action, as one continuous page: each section is a sheet that settles over
 * the last with a large, gentle curve (layout, so it survives Reduce
 * Motion), the dark photographic bands are sheets the product sheets curve
 * back over, and motion is one-time and quiet (text settles, captures rise,
 * photographs ease from a slight zoom on a scroll timeline). Not-found on a
 * Production build.
 */

/** The sheet's curved top: it overlaps the sheet above by its own radius. */
const SHEET =
  "relative -mt-10 rounded-t-[40px] md:-mt-16 md:rounded-t-[64px] shadow-[0_-1px_0_var(--edge)]";

function Sheet({
  labelledBy,
  tone,
  children,
  z,
}: {
  labelledBy: string;
  tone: "canvas" | "surface";
  children: ReactNode;
  z: number;
}) {
  return (
    <section
      aria-labelledby={labelledBy}
      className={cn(SHEET, tone === "surface" ? "bg-surface" : "bg-canvas")}
      style={{ zIndex: z }}
    >
      <div className={cn(CONTAINER, "pt-20 pb-24 md:pt-28 md:pb-32")}>
        {children}
      </div>
    </section>
  );
}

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

export default function CinematicFlowConcept() {
  if (!previewRoutesAllowed()) notFound();
  const s = LANDING_SECTIONS;
  const demo = buildProgressionDemo();
  const band = "relative -mt-10 rounded-t-[40px] md:-mt-16 md:rounded-t-[64px]";

  return (
    <ConceptFrame concept="a" header="bar">
      {/* Hero: the live words; the lines stagger, the Today pair settles. */}
      <section
        aria-labelledby="hero"
        className="relative z-0 bg-[radial-gradient(80%_60%_at_50%_0%,var(--color-canvas-wash),transparent_70%)] pb-16"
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
            <div className="lc-settle w-full">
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

      <Sheet labelledBy={s.today.id} tone="surface" z={1}>
        <Feature section={s.today} media={<PhoneShot shot="spotlight" />} />
      </Sheet>

      <Sheet labelledBy={s.call.id} tone="canvas" z={2}>
        <Feature
          section={s.call}
          flip
          media={<ScreenshotSwitch shot="exercise" from="lg" />}
        >
          <ProgressionDemo data={demo} variant="compact" className="mt-2" />
        </Feature>
      </Sheet>

      {/* The effort band: a dark sheet over the call; its photograph eases in. */}
      <ConceptPhotoBand
        slot="effort"
        labelledBy={EFFORT_BAND.id}
        className={cn(band, "z-3")}
        photoClassName="lc-band-photo"
        contentClassName="md:pb-36"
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

      {/* The log curves back over the bottom of the photograph. */}
      <Sheet labelledBy={s.log.id} tone="canvas" z={4}>
        <Feature
          section={s.log}
          media={<ScreenshotPair desktop="history" phone="workout" from="lg" />}
        />
      </Sheet>

      <Sheet labelledBy={s.gyms.id} tone="surface" z={5}>
        <Feature section={s.gyms}>
          <GymLine />
        </Feature>
      </Sheet>

      <Sheet labelledBy={s.friends.id} tone="canvas" z={6}>
        <Feature section={s.friends} flip media={<PhoneShot shot="profile" />}>
          <PrivacyCard />
        </Feature>
      </Sheet>

      <Sheet labelledBy={s.help.id} tone="surface" z={7}>
        <Feature section={s.help} media={<PhoneShot shot="help" />}>
          <HelpBrowse />
        </Feature>
      </Sheet>

      <ConceptPhotoBand
        slot="boundary"
        labelledBy={s.boundary.id}
        className={cn(band, "z-8")}
        photoClassName="lc-band-photo"
        contentClassName="md:pb-36"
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
      </ConceptPhotoBand>

      <Sheet labelledBy={s.plans.id} tone="canvas" z={9}>
        <div className="flex flex-col gap-6">
          <SectionText section={s.plans} />
          <PlanCards staggerFrom={1} />
        </div>
      </Sheet>

      <Sheet labelledBy={s.platforms.id} tone="surface" z={10}>
        <Feature section={s.platforms} />
      </Sheet>

      {/* The closing call to action emerges from its photograph and stays. */}
      <ConceptPhotoBand
        slot="closing"
        labelledBy="get-started"
        className={cn(band, "z-11")}
        photoClassName="lc-band-photo"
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
      </ConceptPhotoBand>
    </ConceptFrame>
  );
}
