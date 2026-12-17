import type { LoadByUnitDto, WeightDto } from "../contracts/units";
import { lbsToKg, lbsToKgExact } from "./convert";
import type { StoredWeight } from "./unchanged";
import type { WeightUnit } from "./weight-unit";

/**
 * Weight Units (A4c spec §6, §11.3; RD-U10): the read-side wire values, built
 * on the server once so no client converts a stored weight itself.
 */

/**
 * A STORED weight in both units plus its entered unit. The entered unit's
 * value is exact: `kg` is the typed kilograms when there are any, and `lb` is
 * always the canonical pounds (for a kilogram entry, `kgToLbs(kg)`). The other
 * unit's value is `lbsToKg`, which for a kilogram entry gives the typed value
 * back exactly (kg → lb → kg is exact, spec §5.3).
 */
export function weightDto(lbs: number, kg: number | null = null): WeightDto {
  return kg !== null
    ? { lb: lbs, kg, unit: "kg" }
    : { lb: lbs, kg: lbsToKg(lbs), unit: "lb" };
}

/** `weightDto`, or null for a bodyweight (no load) value. */
export function weightDtoOrNull(
  lbs: number | null,
  kg: number | null = null,
): WeightDto | null {
  return lbs === null ? null : weightDto(lbs, kg);
}

/**
 * A DERIVED load (an e1RM, a trend value) in both units, each rounded once
 * from the exact canonical number with `round`, the way the legacy pound
 * field is rounded (Math.round for an e1RM).
 */
export function loadByUnit(
  exactLbs: number,
  round: (n: number) => number = Math.round,
): LoadByUnitDto {
  return { lb: round(exactLbs), kg: round(lbsToKgExact(exactLbs)) };
}

/**
 * A stored weight (`{ lbs, kg }`, kg the typed kilograms or null) as the
 * lifter reads it in `unit`: the typed value in its own unit, otherwise the
 * converted one. Server text prints through this.
 */
export function storedWeightIn(w: StoredWeight, unit: WeightUnit): number {
  return unit === "kg" ? (w.kg ?? lbsToKg(w.lbs)) : w.lbs;
}

/**
 * A stored weight from a DTO that may predate Weight Units: `weight[unit]`
 * when the server sent it, otherwise the legacy pounds in pounds, or their
 * shared conversion in kilograms (spec §8.2: a client never converts a
 * stored weight while the field is there).
 */
export function weightValueIn(
  dto: { weightLbs: number; weight?: WeightDto | null },
  unit: WeightUnit,
): number {
  if (dto.weight) return dto.weight[unit];
  return unit === "kg" ? lbsToKg(dto.weightLbs) : dto.weightLbs;
}

/** A derived load from a DTO that may predate Weight Units (spec §8.2). */
export function loadValueIn(
  lbs: number,
  byUnit: LoadByUnitDto | null | undefined,
  unit: WeightUnit,
  round: (n: number) => number = Math.round,
): number {
  if (byUnit) return byUnit[unit];
  return unit === "kg" ? round(lbsToKgExact(lbs)) : lbs;
}

/**
 * `weightValueIn` for a value that may be a bodyweight null: a set, a best
 * set or a record as the reader sees it in `unit`, or null for no load.
 */
export function setWeightIn(
  dto: { weightLbs: number | null; weight?: WeightDto | null },
  unit: WeightUnit,
): number | null {
  if (dto.weightLbs === null) return null;
  return weightValueIn({ weightLbs: dto.weightLbs, weight: dto.weight }, unit);
}
