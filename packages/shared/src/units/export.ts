import { KG_PER_LB } from "./convert";
import type { WeightUnit } from "./weight-unit";

/**
 * Weight Units (A4c spec §11.5; RD-U12): the export document's `units` key,
 * which says how to read its weight columns. Additive: every existing key and
 * value is unchanged and `formatVersion` stays 1 (installed apps save only
 * a version-1 file).
 */
export type ExportUnitsNote = {
  preference: WeightUnit;
  kgPerLb: number;
  rule: string;
};

export const EXPORT_UNITS_RULE =
  "A set or goal with weightKg/targetWeightKg was typed in kg; weightLbs is its canonical pound value.";

export function exportUnitsNote(preference: WeightUnit): ExportUnitsNote {
  return { preference, kgPerLb: KG_PER_LB, rule: EXPORT_UNITS_RULE };
}
