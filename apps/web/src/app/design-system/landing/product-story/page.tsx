import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { SectionLabel } from "@/components/layered/section-label";
import { ConceptFrame } from "@/components/marketing/concepts/concept-frame";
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
import { PhotoBand } from "@/components/marketing/photo-band";
import {
  PhoneShot,
  ScreenshotPair,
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
  title: "Concept B · Interactive Product Story · GainPeak",
  robots: { index: false, follow: false },
};

/**
 * Concept B — Interactive Product Story (GainPeak 2.0 phase F, F2;
 * concepts.md §3). The app is the centerpiece: The call becomes a
 * full-width stage for LANDING-02 (a sample history → the real engine's call
 * → the next weight and the reason), and every other capture sits in the
 * same device stage, sliding in from alternating sides, joined on wide
 * screens by a thin brand line that fills as the sections pass. The live
 * order, words, captures, photographs and calls to action. Not-found on a
 * Production build.
 */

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

/** The one device stage every capture sits in. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-sheet bg-surface-raised p-5 ring-1 ring-edge ring-inset md:p-10">
      {children}
    </div>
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
    <Band labelledBy={section.id}>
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
            {...reveal(1, flip ? "from-start" : "from-end")}
          >
            <Stage>{media}</Stage>
          </div>
        ) : null}
      </div>
    </Band>
  );
}

export default function ProductStoryConcept() {
  if (!previewRoutesAllowed()) notFound();
  const s = LANDING_SECTIONS;
  const demo = buildProgressionDemo();

  return (
    <ConceptFrame concept="b" header="solid">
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

      {/* The story: Today to Plans, joined by the line on wide screens. */}
      <div className="lc-story relative">
        <div
          aria-hidden
          className="absolute top-24 bottom-24 left-[calc(50%-38.5rem)] hidden w-0.5 rounded-full bg-edge xl:block forced-colors:hidden"
        >
          <div className="lc-story-fill absolute inset-0 rounded-full bg-text-secondary" />
        </div>

        <Feature section={s.today} media={<PhoneShot shot="spotlight" />} />

        {/* The call: the LANDING-02 stage, full width. */}
        <Band labelledBy={s.call.id}>
          <div className="flex flex-col gap-8">
            <SectionText section={s.call} />
            <div
              className="grid items-start gap-6 lg:grid-cols-12"
              {...reveal(1, "rise")}
            >
              <div className="layered-card rounded-sheet p-4 md:p-6 lg:col-span-8">
                <ProgressionDemo data={demo} variant="stage" />
              </div>
              <figure className="flex flex-col items-center gap-2.5 lg:col-span-4">
                <PhoneShot shot="exercise" />
                <figcaption className="max-w-75 text-center text-[13px] leading-[18px] text-text-secondary">
                  {HERO.caption}
                </figcaption>
              </figure>
            </div>
          </div>
        </Band>

        <PhotoBand slot="effort" labelledBy={EFFORT_BAND.id}>
          <div className="flex flex-col gap-3.5">
            <h2 id={EFFORT_BAND.id} className={BAND_TITLE} {...reveal(0)}>
              {EFFORT_BAND.title}
            </h2>
            <p className={BAND_BODY} {...reveal(1)}>
              {EFFORT_BAND.body}
            </p>
          </div>
        </PhotoBand>

        <Feature
          section={s.log}
          media={<ScreenshotPair desktop="history" phone="workout" from="lg" />}
        />

        <Feature section={s.gyms}>
          <GymLine />
        </Feature>

        <Feature section={s.friends} flip media={<PhoneShot shot="profile" />}>
          <PrivacyCard />
        </Feature>

        <Feature section={s.help} media={<PhoneShot shot="help" />}>
          <HelpBrowse />
        </Feature>

        <PhotoBand slot="boundary" labelledBy={s.boundary.id}>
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

        <Band labelledBy={s.plans.id}>
          <div className="flex flex-col gap-6">
            <SectionText section={s.plans} />
            <PlanCards staggerFrom={1} />
          </div>
        </Band>
      </div>

      <Feature section={s.platforms} />

      <PhotoBand slot="closing" labelledBy="get-started">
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
    </ConceptFrame>
  );
}
