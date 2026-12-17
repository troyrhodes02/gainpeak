/**
 * Weight Units (A4c spec §11.4; RD-U5, RD-U6, Open Question 3 default): the
 * suggested load of a call in either unit.
 *
 * The CALL is never made here: the engine decides once, on canonical pounds,
 * and the trust check stays `lbs === decision.latestTopLoadLbs`. This module
 * only words the number for the trusted working set, per unit `u`:
 *
 *   1. working_u is the set's typed value when it was typed in `u`; otherwise
 *      its conversion (`lbsToKg`, or the canonical `weight_lbs` for pounds);
 *   2. Progress: working_u + progressIncrement(u) (5 lb, 2.5 kg); when
 *      working_u was converted, rounded half up to CONVERTED_LOAD_RESOLUTION
 *      (0.5), so a converted number never shows false precision;
 *   3. scheduled deload: floor(working_u × 0.9 / loadStep(u)) × loadStep(u).
 *
 * A pound-typed history in pounds is exactly the shipped arithmetic
 * (working + 5; 90% down to 5 lb), so the legacy `lbs` field an installed app
 * reads is unchanged for every pound-typed history (spec §11.4,
 * Compatibility).
 *
 *   100 kg typed → 102.5 kg / 225.5 lb;  225 lb typed → 230 lb / 104.5 kg;
 *   deload from 100 kg → 90 kg / 195 lb.
 *
 * Pure: no I/O.
 */
import type { LoadByUnitDto } from "../contracts/units";
import { toHundredths } from "../units/convert";
import { storedWeightIn } from "../units/dto";
import type { StoredWeight } from "../units/unchanged";
import type { WeightUnit } from "../units/weight-unit";
import { CONVERTED_LOAD_RESOLUTION, progressIncrement } from "./config";
import { scheduledDeloadLoad } from "./deload";

/** The working weight in `unit`, and whether it had to be converted. */
export function workingIn(
  w: StoredWeight,
  unit: WeightUnit,
): { value: number; converted: boolean } {
  const typedIn: WeightUnit = w.kg !== null ? "kg" : "lb";
  return { value: storedWeightIn(w, unit), converted: typedIn !== unit };
}

/**
 * Round half up to `resolution` (0.5 by default), in integer hundredths so
 * float noise never moves a value across a step (104.56 → 104.5, 225.46 →
 * 225.5, 104.75 → 105).
 */
export function roundToResolution(
  value: number,
  resolution: number = CONVERTED_LOAD_RESOLUTION,
): number {
  const h = toHundredths(value);
  const step = toHundredths(resolution);
  const q = Math.floor(h / step);
  const r = h - q * step;
  return ((2 * r >= step ? q + 1 : q) * step) / 100;
}

/**
 * Round an EXACT (unrounded) value half up to `resolution` once, with no
 * intermediate rounding to hundredths: for a conversion of an older
 * server's pounds (lbsToKgExact), so the result is never rounded twice.
 */
export function roundExactToResolution(
  exact: number,
  resolution: number = CONVERTED_LOAD_RESOLUTION,
): number {
  return toHundredths(Math.round(exact / resolution) * resolution) / 100;
}

/** The Progress suggestion in `unit` (spec §11.4 step 2). */
export function progressLoadIn(w: StoredWeight, unit: WeightUnit): number {
  const { value, converted } = workingIn(w, unit);
  const raw = value + progressIncrement(unit);
  if (converted) return roundToResolution(raw);
  // Pounds typed in pounds: the shipped arithmetic exactly (legacy `lbs`).
  return unit === "lb" ? raw : toHundredths(raw) / 100;
}

/** The scheduled-deload load in `unit` (spec §11.4 step 3). */
export function deloadLoadIn(w: StoredWeight, unit: WeightUnit): number {
  return scheduledDeloadLoad(workingIn(w, unit).value, unit);
}

/** The Progress suggestion in both units. */
export function progressLoadByUnit(w: StoredWeight): LoadByUnitDto {
  return { lb: progressLoadIn(w, "lb"), kg: progressLoadIn(w, "kg") };
}

/** The scheduled-deload load in both units. */
export function deloadLoadByUnit(w: StoredWeight): LoadByUnitDto {
  return { lb: deloadLoadIn(w, "lb"), kg: deloadLoadIn(w, "kg") };
}
