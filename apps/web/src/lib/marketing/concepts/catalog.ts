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
  /**
   * What it costs: the measured load figures (concepts.md §7) and, where a
   * cost is not measured, an estimate that says it is one.
   */
  cost: string;
};

/** How the costs were measured (concepts.md §7). */
export const MEASURED_NOTE =
  "Measured on the pull request's Vercel preview with a cold cache: a 390 px phone viewport, 4× CPU slowdown in Chrome, the median of three loads; LCP is Largest Contentful Paint. All three concepts ship the same 317 KB of JavaScript (the live landing: 277 KB) and moved nothing on load (CLS 0). Scroll cost is not in these numbers; it is estimated.";

/**
 * The proposed hybrid (concepts.md §6, the owner chooses). C's floating header is the only
 * glass it keeps: glass is for floating chrome (the design system), and over
 * the plain canvas C's capsule reads as nearly solid anyway.
 */
export const PROPOSED_HYBRID =
  "Proposed: A as the base, with B's progression demo as the centerpiece of The call. C's floating glass header is an optional extra and the only glass the hybrid would keep. Over the page's plain canvas it reads as nearly solid, so it adds shape more than translucency.";

export const CONCEPTS_INDEX_HREF = "/design-system/landing";

export const CONCEPTS: readonly Concept[] = [
  {
    id: "a",
    letter: "A",
    name: "Cinematic Flow",
    href: "/design-system/landing/cinematic-flow",
    summary:
      "One continuous page instead of stacked rectangles. Each section is a sheet that settles over the last with a large, gentle curve, and the dark photographs are full-width sheets the product sections curve back over. Text settles in a short stagger, captures rise a few pixels into place, and each photograph eases from a slight zoom as it crosses the screen. The progression demo sits compactly inside The call.",
    cost: "Measured: LCP 332 ms, one 55 ms long task. Estimated scroll cost: lowest, as the curves are layout and the motion is one-time transform and opacity.",
  },
  {
    id: "b",
    letter: "B",
    name: "Interactive Product Story",
    href: "/design-system/landing/product-story",
    summary:
      "The app is the centerpiece. The call becomes a full-width stage: pick a sample history for Barbell Bench Press and the sets the rule reads light up, then the real engine's call, next weight and reason settle in. The other captures sit in one consistent device stage that slides in from alternating sides, joined on wide screens by a thin line that fills as you read.",
    cost: "Measured: LCP 436 ms, one 66 ms long task. Estimated scroll cost: low, as the demo only works when a sample is picked.",
  },
  {
    id: "c",
    letter: "C",
    name: "Glass & Depth",
    href: "/design-system/landing/glass-depth",
    summary:
      "Atmosphere through layering. A floating capsule header, the hero's real captures stacked at three depths that flatten gently as you scroll, glass on floating controls and screenshot rims, and product captures that overlap the edges of the photographs so foreground product and background photography meet. A small native carousel shows the phone screens. Over the plain canvas the capsule's glass reads as nearly solid; the translucency shows only where it passes over captures and photographs.",
    cost: "Measured: LCP not recorded by the browser in this run, one 62 ms long task. Estimated scroll cost: highest, as translucent blur repaints while scrolling.",
  },
];

export function conceptById(id: ConceptId): Concept {
  const found = CONCEPTS.find((c) => c.id === id);
  if (!found) throw new Error(`Unknown landing concept: ${id}`);
  return found;
}
