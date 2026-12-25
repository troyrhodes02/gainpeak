/**
 * The in-app GainPeak mark (Overload 2.0 phase E1; RD-E-22, design.md §8):
 * `assets/brand/gainpeak-mark.png`, derived from the master symbol by `npm
 * run brand:derive`. It is its own file, apart from the splash image, so it
 * can change by over-the-air update. The symbol is wide, so the mark is
 * sized by height: the PNG is the ink box plus a small margin, 424 × 240.
 */
export const GAINPEAK_MARK = require("../../assets/brand/gainpeak-mark.png");

/**
 * The mark's width over its height (the PNG's own proportions; wide, not
 * square, deliberately, RD-E-25). tests/native-identity.test.ts reads the
 * PNG and checks it.
 */
export const GAINPEAK_MARK_ASPECT = 424 / 240;

/** The mark's box at a height, in points. */
export function markSize(height: number): { width: number; height: number } {
  return { width: Math.round(height * GAINPEAK_MARK_ASPECT), height };
}
