import "server-only";
import type { Account } from "@/lib/data/account";
import type {
  LoadByUnitDto,
  WeightDto,
} from "@overload/shared/contracts/units";
import { loadByUnit, weightDto } from "@overload/shared/units/dto";
import {
  LEGACY_WEIGHT_VIEW,
  type WeightView,
} from "@overload/shared/units/view";

/**
 * Weight Units (A4c spec §11.2, §11.3; GainPeak RD-E-97): the read side's
 * one door to the request's weight view. Every read that carries a weight
 * asks this for the display unit of its text and whether to add the unit
 * fields; nothing else decides either.
 *
 *  - The web: the account's preference, with the fields.
 *  - The mobile API with `X-Overload-Weight-Units: 1`: the same.
 *  - The mobile API without it (an installed app): pounds and no new field,
 *    so the response is byte-identical to the one before Weight Units.
 */
export function weightViewOf(account: Account): WeightView {
  return account.weightView ?? LEGACY_WEIGHT_VIEW;
}

/** `{ [key]: weightDto(lbs, kg) }` on a unit-aware read; `{}` otherwise. */
export function weightField<K extends string>(
  account: Account,
  key: K,
  lbs: number,
  kg: number | null = null,
): { [P in K]?: WeightDto } {
  return weightViewOf(account).byUnit
    ? ({ [key]: weightDto(lbs, kg) } as { [P in K]?: WeightDto })
    : {};
}

/** `weightField` for a value that may be a bodyweight null. */
export function nullableWeightField<K extends string>(
  account: Account,
  key: K,
  lbs: number | null,
  kg: number | null = null,
): { [P in K]?: WeightDto | null } {
  if (!weightViewOf(account).byUnit) return {};
  return {
    [key]: lbs === null ? null : weightDto(lbs, kg),
  } as { [P in K]?: WeightDto | null };
}

/** `{ [key]: loadByUnit(exact) }` on a unit-aware read; `{}` otherwise. */
export function loadField<K extends string>(
  account: Account,
  key: K,
  exactLbs: number,
  round: (n: number) => number = Math.round,
): { [P in K]?: LoadByUnitDto } {
  return weightViewOf(account).byUnit
    ? ({ [key]: loadByUnit(exactLbs, round) } as { [P in K]?: LoadByUnitDto })
    : {};
}

/** A Prisma Decimal column (or null) as a number (or null). */
export function decimalOrNull(
  value: { toString(): string } | number | null | undefined,
): number | null {
  return value === null || value === undefined ? null : Number(value);
}
