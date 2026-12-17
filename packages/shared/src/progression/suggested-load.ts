/**
 * The suggested load as Today's planned list prints it ("Try 185 lb (+5)",
 * "Try 160 lb (90%)"), shared by the web and the iPhone (Pitch 21g OVE-230).
 * Display only: the number is the server's gated suggestion; null → nothing.
 *
 * Weight Units (A4c spec §8.2, §11.4): in `unit` (pounds by default), from the
 * suggestion's `byUnit` when the server sent it, with the unit's own step as
 * the note ("+5", "+2.5"). An older server sent pounds only: in kilograms
 * that number is converted once from the exact pounds and rounded to 0.5,
 * and a Progress note is left off, because its step was 5 lb, not 2.5 kg.
 */
import { formatWeightWithUnit } from "../units/format";
import { roundExactToResolution } from "./loads-by-unit";
import { lbsToKgExact } from "../units/convert";
import type { WeightUnit } from "../units/weight-unit";
import { progressIncrement } from "./config";
import type { SuggestedLoadDto } from "./types";

export function suggestedLoadLabel(
  suggestion: SuggestedLoadDto,
  unit: WeightUnit = "lb",
): string | null {
  if (!suggestion) return null;
  const progress = suggestion.kind === "progress_increment";
  const fromServer = suggestion.byUnit?.[unit];
  if (fromServer === undefined && unit === "kg") {
    const kg = roundExactToResolution(lbsToKgExact(suggestion.lbs));
    return `Try ${formatWeightWithUnit(kg, unit)}${progress ? "" : " (90%)"}`;
  }
  const value = fromServer ?? suggestion.lbs;
  const note = progress ? `+${progressIncrement(unit)}` : "90%";
  return `Try ${formatWeightWithUnit(value, unit)} (${note})`;
}
