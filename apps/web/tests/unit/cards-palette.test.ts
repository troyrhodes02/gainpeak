import { colors } from "@overload/shared/design/tokens";
import { contrastRatio } from "@overload/shared/design/contrast";
import {
  CARD_FIT_BACKDROP,
  CARD_PALETTE,
  SPOTLIGHT,
} from "@overload/shared/cards/render";

/**
 * GainPeak 2.0 RD-E-24: the progress-card palette follows the GainPeak
 * tokens. The shared renderer can import nothing at run time (it is also
 * the iPhone's generated web-view script), so its colors are literals; this
 * test keeps each one equal to the token it stands for, so a token change
 * that is not carried into the cards fails here.
 */
const { dark, light } = colors;

/** `#rrggbb` as the `rgba(r, g, b, a)` the renderer writes. */
function rgba(hex: string, alpha: number): string {
  const n = (i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `rgba(${n(1)}, ${n(3)}, ${n(5)}, ${alpha})`;
}

describe("the card palette is the GainPeak tokens (RD-E-24)", () => {
  it("Dark", () => {
    expect(CARD_PALETTE.dark).toEqual({
      background: dark.canvas,
      glowFrom: rgba(dark.surface, 0),
      glowTo: rgba(dark.surface, 1),
      text: dark.foreground,
      muted: dark.textSecondary,
      eyebrow: dark.accentText,
      rule: dark.surfaceInset,
      panel: dark.surface,
      panelEdge: null,
    });
  });

  it("Light", () => {
    expect(CARD_PALETTE.light).toEqual({
      background: light.canvas,
      glowFrom: rgba(light.surface, 0),
      glowTo: rgba(light.surface, 1),
      text: light.foreground,
      muted: light.textSecondary,
      eyebrow: light.accentText,
      rule: light.surfaceStrong,
      panel: light.surface,
      panelEdge: light.surfaceStrong,
    });
  });

  it("Photo and Video sit on the dark canvas; the fit backdrop is it too", () => {
    expect(CARD_PALETTE.media.background).toBe(dark.canvas);
    expect(CARD_FIT_BACKDROP).toBe(dark.canvas);
  });

  it("Spotlight: the slab is primary, the accents accentText, the boards surface, the stripes brand", () => {
    expect(SPOTLIGHT.slab).toBe(dark.primary);
    expect(SPOTLIGHT.slab).toBe(light.primary);
    expect(SPOTLIGHT.slabText).toBe(dark.primaryForeground);
    expect(SPOTLIGHT.accent).toEqual({
      dark: dark.accentText,
      light: light.accentText,
      media: dark.accentText,
    });
    expect(SPOTLIGHT.board).toEqual({
      dark: dark.surface,
      light: light.surface,
      media: rgba(dark.canvas, 0.74),
    });
    expect(SPOTLIGHT.boardEdge.light).toBe(light.surfaceStrong);
    expect(SPOTLIGHT.stripe).toEqual({
      dark: rgba(dark.brand, 0.07),
      light: rgba(light.brand, 0.06),
    });
  });

  it("no Overload-era blue or black is left", () => {
    const all = JSON.stringify({
      CARD_PALETTE,
      SPOTLIGHT,
      CARD_FIT_BACKDROP,
    }).toLowerCase();
    for (const old of [
      "#0159fd",
      "#2f7bff",
      "#0b0b0c",
      "#141416",
      "#f2f2f3",
      "#0e0e10",
      "1, 89, 253",
      "47, 123, 255",
    ])
      expect(all).not.toContain(old);
  });

  it("the card's text pairs read at AA (the slab's 90 % eyebrow at 4.5:1 too)", () => {
    for (const t of ["dark", "light"] as const) {
      const p = CARD_PALETTE[t];
      for (const bg of [p.background, p.panel]) {
        expect(contrastRatio(p.text, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.muted, bg)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(p.eyebrow, bg)).toBeGreaterThanOrEqual(4.5);
      }
    }
    expect(contrastRatio(SPOTLIGHT.slabText, SPOTLIGHT.slab)).toBeGreaterThan(
      5.1,
    );
    expect(contrastRatio("#ffffffe6", SPOTLIGHT.slab)).toBeGreaterThanOrEqual(
      4.5,
    );
  });
});
