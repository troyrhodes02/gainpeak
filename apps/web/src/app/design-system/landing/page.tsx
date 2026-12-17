import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SectionLabel } from "@/components/layered/section-label";
import { ConceptFrame } from "@/components/marketing/concepts/concept-frame";
import {
  CONCEPTS,
  MEASURED_NOTE,
  PROPOSED_HYBRID,
} from "@/lib/marketing/concepts/catalog";
import { previewRoutesAllowed } from "@/lib/env/preview-routes";

export const metadata: Metadata = {
  title: "Landing concepts · GainPeak",
  robots: { index: false, follow: false },
};

/**
 * The landing concepts' index (GainPeak 2.0 phase F, F2; brief §4): the three
 * previews side by side with what makes each distinct and what it costs, and
 * the gate statement. Static mock-free content: the concepts' own catalogue.
 * Not-found on a Production build.
 */
export default function LandingConceptsIndex() {
  if (!previewRoutesAllowed()) notFound();
  return (
    <ConceptFrame concept={null} header="solid">
      <div className="mx-auto flex w-full max-w-300 flex-col gap-8 px-4 py-10 md:px-6 md:py-16 lg:px-8">
        <div className="flex max-w-170 flex-col gap-3">
          <SectionLabel as="p">GainPeak 2.0 · phase F</SectionLabel>
          <h1 className="text-[30px] leading-9 font-medium tracking-[-0.02em]">
            Three landing concepts
          </h1>
          <p className="text-[17px] leading-[26px] text-text-secondary">
            Each is the whole landing page, with the same words, real captures,
            photographs and buttons as the live one, styled and moved
            differently. Compare them on a phone and a desktop, in light and
            dark, and with Reduce Motion on.
          </p>
          <p className="layered-panel rounded-panel px-4 py-3 text-[15px] leading-[21px] text-foreground">
            The live landing page is unchanged. These previews exist only on
            staging and preview builds, and are hidden from search.
          </p>
          <p className="text-[15px] leading-[22px] text-foreground">
            {PROPOSED_HYBRID}
          </p>
        </div>
        <ul className="grid gap-4 lg:grid-cols-3">
          {CONCEPTS.map((c) => (
            <li key={c.id} className="flex">
              <article
                aria-labelledby={`concept-${c.id}`}
                className="layered-card flex flex-1 flex-col gap-4 rounded-card p-5"
              >
                <div className="flex flex-col gap-2">
                  <SectionLabel as="p">{`Concept ${c.letter}`}</SectionLabel>
                  <h2
                    id={`concept-${c.id}`}
                    className="text-[22px] leading-7 font-medium tracking-[-0.01em]"
                  >
                    {c.name}
                  </h2>
                  <p className="text-[15px] leading-[22px] text-text-secondary">
                    {c.summary}
                  </p>
                  <p className="text-[13.5px] leading-[18px] text-text-secondary">
                    {c.cost}
                  </p>
                </div>
                <Link
                  href={c.href}
                  className="mt-auto inline-flex min-h-11 items-center gap-1.5 self-start rounded-md text-[15px] font-medium text-accent-text underline-offset-4 hover:underline"
                >
                  Open {c.name}
                  <ChevronRight
                    aria-hidden
                    strokeWidth={2}
                    className="size-4"
                  />
                </Link>
              </article>
            </li>
          ))}
        </ul>
        <p className="max-w-170 text-[13.5px] leading-[19px] text-text-secondary">
          {MEASURED_NOTE}
        </p>
      </div>
    </ConceptFrame>
  );
}
