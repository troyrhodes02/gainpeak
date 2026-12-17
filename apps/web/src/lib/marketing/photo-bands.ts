/**
 * The landing's three photo bands (GainPeak 2.0 E7; spec RD-E-30, RD-E-31;
 * design.md §9). Pure data, shared by the band component and its contrast
 * test, so the scrim the page draws is the scrim the test measures.
 *
 * The images are derived by `npm run brand:photos`
 * (scripts/brand/derive-photos.mjs) from the committed masters and never
 * upscaled: the wide file is the whole 1672 × 941 frame, the tall file an
 * art-directed 2:3 crop of it. Neither is darkened; the scrims below are CSS,
 * drawn from the `canvas` token of the band's forced-dark scope (#101114).
 */

export type PhotoSlot = "boundary" | "effort" | "closing";

export type BandImage = { src: string; width: number; height: number };

export type PhotoBand = {
  /** 768 px and up. */
  wide: BandImage;
  /** Under 768 px. */
  tall: BandImage;
  /**
   * object-position, in percent: the tall crop keeps its bottom (the subject)
   * and centres; the wide frame keeps its right side (the right-weighted
   * subject) and the slot's chosen height.
   */
  position: { tall: [number, number]; wide: [number, number] };
  /** The same positions as Tailwind classes (whole names, for the scanner). */
  positionClass: string;
};

const wide = (slot: PhotoSlot): BandImage => ({
  src: `/landing/band-${slot}-wide.webp`,
  width: 1672,
  height: 941,
});
const tall = (slot: PhotoSlot): BandImage => ({
  src: `/landing/band-${slot}-tall.webp`,
  width: 627,
  height: 941,
});

export const PHOTO_BANDS: Record<PhotoSlot, PhotoBand> = {
  // The racks and the loaded bar on the right; the floor recedes left.
  boundary: {
    wide: wide("boundary"),
    tall: tall("boundary"),
    position: { tall: [50, 100], wide: [100, 50] },
    positionClass: "object-[50%_100%] md:object-[100%_50%]",
  },
  // Lower than centre, so the shoes stay in frame when a wide band crops
  // its height.
  effort: {
    wide: wide("effort"),
    tall: tall("effort"),
    position: { tall: [50, 100], wide: [100, 75] },
    positionClass: "object-[50%_100%] md:object-[100%_75%]",
  },
  // The belt, bowl and towel sit low in the frame.
  closing: {
    wide: wide("closing"),
    tall: tall("closing"),
    position: { tall: [50, 100], wide: [100, 70] },
    positionClass: "object-[50%_100%] md:object-[100%_70%]",
  },
};

/**
 * A gradient stop: `at` is a share of the gradient's length, `vw` an offset in
 * viewport-width units (so a phone band's stops track its reserved photo
 * zone), `alpha` the canvas's opacity there.
 */
export type ScrimStop = { at: number; vw?: number; alpha: number };

/** The wide band's text-safe area: its left 55% (RD-E-31). */
export const WIDE_SAFE_SHARE = 0.55;

/**
 * Under 768 px the band reserves its bottom `PHONE_PHOTO_ZONE_VW` vw for the
 * subject (the content's bottom padding), so the text, however long, stays
 * in the top part (about the top 60%, RD-E-31) and never over the subject.
 */
export const PHONE_PHOTO_ZONE_VW = 80;

/**
 * The scrims, measured by tests/unit/landing-photo-contrast.test.ts against
 * the derived files: every text colour the bands use (foreground,
 * textSecondary, accentText in the dark scope) passes 4.5:1 over the
 * brightest pixel of the text-safe area, at every modelled width.
 */
export const PHOTO_SCRIM = {
  /** 768 px and up, left to right: strong over the text, gone by 85%. */
  wideSide: [
    { at: 0, alpha: 0.92 },
    { at: WIDE_SAFE_SHARE, alpha: 0.86 },
    { at: 0.85, alpha: 0 },
  ],
  /** 768 px and up, bottom to top: settles the floor into the band's edge. */
  wideBottom: [
    { at: 0, alpha: 0.6 },
    { at: 1 / 3, alpha: 0 },
  ],
  /** Under 768 px, top to bottom: strong down to the photo zone, then fades. */
  tall: [
    { at: 0, alpha: 0.9 },
    { at: 1, vw: -PHONE_PHOTO_ZONE_VW, alpha: 0.9 },
    { at: 1, vw: -PHONE_PHOTO_ZONE_VW / 2, alpha: 0 },
  ],
} as const satisfies Record<string, readonly ScrimStop[]>;

const pct = (n: number) => `${Math.round(n * 1e4) / 100}%`;

function stopPosition(stop: ScrimStop): string {
  if (!stop.vw) return pct(stop.at);
  const sign = stop.vw < 0 ? "-" : "+";
  return `calc(${pct(stop.at)} ${sign} ${Math.abs(stop.vw)}vw)`;
}

/** A CSS linear-gradient of the `canvas` token at each stop's opacity. */
export function scrimGradient(
  direction: "to right" | "to top" | "to bottom",
  stops: readonly ScrimStop[],
): string {
  const parts = stops.map(
    (s) =>
      `color-mix(in srgb, var(--canvas) ${pct(s.alpha)}, transparent) ${stopPosition(s)}`,
  );
  return `linear-gradient(${direction}, ${parts.join(", ")})`;
}
