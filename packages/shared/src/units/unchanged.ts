import type { WeightInput } from "../contracts/units";
import { hasAtMostDecimals } from "../logging/weight";
import { lbsToKg, toHundredths } from "./convert";
import type { WeightUnit } from "./weight-unit";

/**
 * Weight Units (A4c spec §10.3; integrity review R3, R4): the one rule for
 * "the lifter left the weight alone". A form prefilled with a stored weight
 * shows it in the lifter's unit; saving it untouched must never rewrite the
 * set, change its entered unit, or turn an identical retry into a conflict.
 *
 * Both functions read only stored values (`lbs` canonical, `kg` the typed
 * kilograms or null) and the typed input, which carries its own unit. The
 * account's preference is never consulted.
 */

export type StoredWeight = { lbs: number; kg: number | null };

/** The stored weight as the lifter sees it in `unit`. */
export function storedIn(stored: StoredWeight, unit: WeightUnit): number {
  return unit === "kg" ? (stored.kg ?? lbsToKg(stored.lbs)) : stored.lbs;
}

/**
 * A typed weight is unchanged when it equals the stored weight shown in the
 * typed unit. A value with more than two decimals never equals a stored one
 * (it is refused, never rounded: OVE-135), so it always reaches validation.
 */
export function isUnchangedWeight(
  stored: StoredWeight,
  typed: WeightInput,
): boolean {
  if (!Number.isFinite(typed.value) || !hasAtMostDecimals(typed.value, 2)) {
    return false;
  }
  return (
    toHundredths(typed.value) === toHundredths(storedIn(stored, typed.unit))
  );
}
