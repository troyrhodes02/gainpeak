import type { WeightInput } from "../contracts/units";
import {
  isWeightUnit,
  WEIGHT_UNIT_MESSAGE,
  type WeightUnit,
} from "./weight-unit";

/**
 * Weight Units (A4c spec §11.1; RD-U8): which typed weight a set request
 * carries. When the request has `weight` (including null), it is used and
 * wins over `weightLbs`; otherwise a legacy `weightLbs` is a pound entry.
 * The unit always comes from the request itself, never from the account's
 * preference.
 *
 * Shape only: the value is checked afterwards with `checkWeight(value, unit)`.
 * `field` names the request field a message belongs to.
 */
export type TypedWeight =
  | {
      ok: true;
      field: "weight" | "weightLbs";
      /** null: no weight (a bodyweight set, or nothing sent). */
      typed: { value: unknown; unit: WeightUnit } | null;
    }
  | { ok: false; field: "weight"; message: string };

export function typedWeightOf(input: {
  weight?: WeightInput | null | unknown;
  weightLbs?: number | null | unknown;
}): TypedWeight {
  if (input.weight !== undefined) {
    const w = input.weight;
    if (w === null) return { ok: true, field: "weight", typed: null };
    if (typeof w === "object" && isWeightUnit((w as { unit?: unknown }).unit)) {
      const { value, unit } = w as { value?: unknown; unit: WeightUnit };
      return { ok: true, field: "weight", typed: { value, unit } };
    }
    return { ok: false, field: "weight", message: WEIGHT_UNIT_MESSAGE };
  }
  const lbs = input.weightLbs;
  if (lbs === undefined || lbs === null) {
    return { ok: true, field: "weightLbs", typed: null };
  }
  return { ok: true, field: "weightLbs", typed: { value: lbs, unit: "lb" } };
}
