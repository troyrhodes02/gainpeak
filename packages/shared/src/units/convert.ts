/**
 * Weight Units (A4c spec §5.3, §10.1; RD-U1, RD-U3): the ONLY home of the
 * pound–kilogram conversion. A guard test keeps the constant out of every
 * other source file.
 *
 * Pounds stay canonical. A weight typed in kilograms is stored exactly as
 * typed (`weight_kg`) beside its canonical pounds (`weight_lbs`), which 9y's
 * CHECK pins to `round(weight_kg / 0.45359237, 2)`. `kgToLbs` is that same
 * function, computed in integer hundredths so it can never land a hundredth
 * away from Postgres (integrity review R1; an integration test compares the
 * two for every kg value).
 *
 * Exactness (spec §5.3):
 *  - kg → lb → kg is exact for every kg value with at most two decimals;
 *  - lb → kg → lb is NOT (100.01 lb → 45.36 kg → 100.00 lb), which is why a
 *    pound entry is never re-derived from kilograms;
 *  - kg → lb has no rounding ties, because 45,359,237 is odd.
 *
 * Pure: no I/O.
 */

/** Kilograms in one pound, exact by international definition (1959). */
export const KG_PER_LB = 0.45359237;

/** KG_PER_LB × 10⁸, the integer the hundredths arithmetic divides by. */
const KG_PER_LB_E8 = 45_359_237;
const E8 = 100_000_000;

/** A value with at most two decimals as integer hundredths (185.1 → 18510). */
export function toHundredths(value: number): number {
  return Math.round(value * 100);
}

/** Integer division rounding half up, for non-negative safe integers. */
function divRoundHalfUp(n: number, d: number): number {
  const q = Math.floor(n / d);
  const r = n - q * d;
  return 2 * r >= d ? q + 1 : q;
}

/**
 * Canonical pounds for a typed kilogram value: `round(kg / 0.45359237, 2)`,
 * half up, in integer hundredths (`kgHundredths × 10⁸ / 45,359,237`; at most
 * 4.6 × 10¹³, inside 2⁵³). Defined for 0 ≤ kg ≤ 4,535.92 with at most two
 * decimals, the values `checkWeight(…, "kg")` accepts.
 */
export function kgToLbs(kg: number): number {
  const hundredths = toHundredths(kg);
  if (hundredths < 0) return -kgToLbs(-kg);
  return divRoundHalfUp(hundredths * E8, KG_PER_LB_E8) / 100;
}

/**
 * A STORED pound value shown in kilograms: two decimals, half up, in integer
 * hundredths (`lbHundredths × 45,359,237 / 10⁸`). For display and for
 * unchanged-detection only; never written back as a typed value.
 */
export function lbsToKg(lbs: number): number {
  const hundredths = toHundredths(lbs);
  if (hundredths < 0) return -lbsToKg(-lbs);
  return divRoundHalfUp(hundredths * KG_PER_LB_E8, E8) / 100;
}

/**
 * A DERIVED pound number (e1RM, a chart value, a suggestion base) in
 * kilograms, unrounded: callers round it once, the way the pound value is
 * rounded.
 */
export function lbsToKgExact(lbs: number): number {
  return lbs * KG_PER_LB;
}
