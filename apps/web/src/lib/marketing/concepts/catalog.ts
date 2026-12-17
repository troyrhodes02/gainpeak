/**
 * The three landing concepts (GainPeak 2.0 phase F, brief §4; concepts.md).
 * Preview routes under the design-system gallery for the owner's selection;
 * the live landing page is unchanged. Pure data, read by the index page and
 * the preview switcher.
 */

export type ConceptId = "a" | "b" | "c";

export type Concept = {
  id: ConceptId;
  letter: "A" | "B" | "C";
  name: string;
  href: `/design-system/landing/${string}`;
  /** The one-paragraph description on the index page. */
  summary: string;
  /** What it costs, in one line. */
  cost: string;
};

export const CONCEPTS_INDEX_HREF = "/design-system/landing";

export const CONCEPTS: readonly Concept[] = [
  {
    id: "a",
    letter: "A",
    name: "Cinematic Flow",
    href: "/design-system/landing/cinematic-flow",
    summary:
      "One continuous page instead of stacked rectangles. Each section is a sheet that settles over the last with a large, gentle curve, and the dark photographs are full-width sheets the product sections curve back over. Text settles in a short stagger, captures rise a few pixels into place, and each photograph eases from a slight zoom as it crosses the screen. The progression demo sits compactly inside The call.",
    cost: "Lowest: the curves are layout, the motion is one-time transform and opacity.",
  },
  {
    id: "b",
    letter: "B",
    name: "Interactive Product Story",
    href: "/design-system/landing/product-story",
    summary:
      "The app is the centerpiece. The call becomes a full-width stage: pick a sample history for Barbell Bench Press and the sets the rule reads light up, then the real engine's call, next weight and reason settle in. The other captures sit in one consistent device stage that slides in from alternating sides, joined on wide screens by a thin line that fills as you read.",
    cost: "Medium: the same small scripts as A, with the demo doing the most visible work.",
  },
  {
    id: "c",
    letter: "C",
    name: "Glass & Depth",
    href: "/design-system/landing/glass-depth",
    summary:
      "Atmosphere through layering. A floating glass header, the hero's real captures stacked at three depths that flatten gently as you scroll, glass only on floating controls and screenshot rims, and product captures that overlap the edges of the photographs so foreground product and background photography meet. A small native carousel shows the phone screens.",
    cost: "Highest: translucent surfaces and a layered hero cost more on older phones.",
  },
];

export function conceptById(id: ConceptId): Concept {
  const found = CONCEPTS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown landing concept: ${id}`);
  return found;
}
