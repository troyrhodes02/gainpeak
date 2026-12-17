/**
 * The social image's pure parts (Overload 2.0 D, design §8; spec §9.6;
 * RD-D-58): the style og.ts injects so the lockup is captured on a
 * transparent background, and the template filled from the shared tokens.
 * No browser and no file access, so the unit tests load it.
 */
import { colors, elevation, radius } from "@overload/shared/design/tokens";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;
/**
 * The mark's height in the image (design §8). 56 px when the word was
 * "Overload"; GainPeak 2.0 E9 (RD-E-125) draws it at 48 px, because the
 * GainPeak lockup's wide mark and word reached the screenshot frame at 56.
 */
export const OG_MARK_HEIGHT = 48;
/** Where the lockup starts (og-template.html's `.lockup` left). */
export const OG_LOCKUP_LEFT = 80;
/** The least clear space between the lockup's end and the frame (RD-E-125). */
export const OG_LOCKUP_CLEARANCE = 40;

/**
 * Injected into the preview's dark /welcome before the lockup's element
 * capture. A transparent screenshot removes only the page's default
 * background, so the canvas, the body, the header and its glass fill
 * (background, backdrop filter and the bottom hairline) are cleared too:
 * only the mark and the word remain.
 */
export const TRANSPARENT_HEADER_CSS = [
  "html, body {",
  "  background: transparent !important;",
  "  background-color: transparent !important;",
  "  background-image: none !important;",
  "}",
  "header, header.glass, header * {",
  "  background: transparent !important;",
  "  background-color: transparent !important;",
  "  background-image: none !important;",
  "  backdrop-filter: none !important;",
  "  -webkit-backdrop-filter: none !important;",
  "  box-shadow: none !important;",
  "}",
  "header {",
  "  border-bottom-color: transparent !important;",
  "  border-bottom-width: 0 !important;",
  "}",
].join("\n");

/** Where the Today capture sits: a radius-20 frame bleeding off the right and bottom. */
export const OG_FRAME = {
  left: 456,
  top: 96,
  width: OG_WIDTH - 456 + 40,
  height: OG_HEIGHT - 96 + 40,
} as const;

export type OgInputs = {
  /** The lockup capture (a data URL) and its size in CSS pixels at DPR 1. */
  lockup: { src: string; width: number; height: number };
  /** The dark desktop Today capture (a data URL), its natural width, and the crop. */
  shot: { src: string; width: number; left: number; top: number };
};

function shadowCss(
  shadows: readonly {
    x: number;
    y: number;
    blur: number;
    spread: number;
    color: string;
  }[],
): string {
  return shadows
    .map((s) => `${s.x}px ${s.y}px ${s.blur}px ${s.spread}px ${s.color}`)
    .join(", ");
}

/** Fill og-template.html. Every placeholder must be filled; a missing one throws. */
export function composeOgHtml(template: string, inputs: OgInputs): string {
  const dark = colors.dark;
  const values: Record<string, string> = {
    CANVAS: dark.canvas,
    CANVAS_WASH: dark.canvasWash,
    SURFACE: dark.surface,
    CARD_RING: dark.cardRing,
    RADIUS_CARD: String(radius.card),
    ELEVATION_CARD: shadowCss(elevation.dark.card),
    FRAME_LEFT: String(OG_FRAME.left),
    FRAME_TOP: String(OG_FRAME.top),
    FRAME_WIDTH: String(OG_FRAME.width),
    FRAME_HEIGHT: String(OG_FRAME.height),
    LOCKUP_SRC: inputs.lockup.src,
    LOCKUP_WIDTH: String(inputs.lockup.width),
    LOCKUP_HEIGHT: String(inputs.lockup.height),
    SHOT_SRC: inputs.shot.src,
    SHOT_WIDTH: String(inputs.shot.width),
    SHOT_LEFT: String(inputs.shot.left),
    SHOT_TOP: String(inputs.shot.top),
  };
  const html = template.replace(/\{\{([A-Z_]+)\}\}/g, (_m, key: string) => {
    const value = values[key];
    if (value === undefined)
      throw new Error(`og-template: no value for ${key}`);
    return value;
  });
  return html;
}

/**
 * Refuse a lockup that would run into the screenshot frame: it must end at
 * least OG_LOCKUP_CLEARANCE before OG_FRAME.left (RD-E-125).
 */
export function assertLockupFits(lockupWidth: number): void {
  if (OG_LOCKUP_LEFT + lockupWidth + OG_LOCKUP_CLEARANCE > OG_FRAME.left) {
    throw new Error(
      `the lockup (${lockupWidth} px) runs into the frame at ${OG_FRAME.left}`,
    );
  }
}

/** The device scale that draws a mark of `markCssHeight` CSS px at OG_MARK_HEIGHT pixels. */
export function lockupScale(markCssHeight: number): number {
  if (!(markCssHeight > 0)) throw new Error("the mark has no height");
  return OG_MARK_HEIGHT / markCssHeight;
}
