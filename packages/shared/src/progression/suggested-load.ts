/**
 * The suggested load as Today's planned list prints it ("Try 185 lb (+5)",
 * "Try 160 lb (90%)"), shared by the web and the iPhone (Pitch 21g OVE-230).
 * Display only: the number is the server's gated suggestion; null → nothing.
 *
 * Weight Units (A4c spec §8.2, §11.4): in `unit` (pounds by default), from the
 * suggestion's `byUnit` when the server sent it; an older server's pounds are
 * converted through the shared conversion only then. The note is the unit's
 * own step ("+5", "+2.5").
 */
import { formatWeightWithUnit } from "../units/format";
import { roundToResolution } from "./loads-by-unit";
import { lbsToKgExact } from "../units/convert";
import type { WeightUnit } from "../units/weight-unit";
import { progressIncrement } from "./config";
import type { SuggestedLoadDto } from "./types";

export function suggestedLoadLabel(
  suggestion: SuggestedLoadDto,
  unit: WeightUnit = "lb",
): string | null {
  if (!suggestion) return null;
  const note =
    suggestion.kind === "progress_increment"
      ? `+${progressIncrement(unit)}`
      : "90%";
  const value =
    suggestion.byUnit?.[unit] ??
    (unit === "kg"
      ? roundToResolution(lbsToKgExact(suggestion.lbs))
      : suggestion.lbs);
  return `Try ${formatWeightWithUnit(value, unit)} (${note})`;
}
