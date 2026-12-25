import { rirSuffix } from "@overload/shared/logging/rir";
import type { WeightDto } from "@overload/shared/contracts/units";
import { setWeightIn } from "@overload/shared/units/dto";
import {
  formatStoredWeight,
  formatStoredWeightWithUnit,
  storedWeightSpoken,
  unitLabel,
} from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";

type SetValue = {
  weightLbs: number | null;
  /** Weight Units (A4c §11.3): the weight in both units, on a unit-aware read. */
  weight?: WeightDto | null;
  reps: number;
  rir: number | null;
  extra: boolean;
};

/**
 * Weight Units (A4c design Screen 7; GainPeak E8c-2): every label here
 * prints the weight in `unit` (pounds by default) from the server's
 * per-unit field, and every unit word comes from the shared formatters
 * (RD-U13: "lb" and "kg" on screen, never "lbs"; spoken "pounds" and
 * "kilograms").
 */

/**
 * A logged set's visible value, one wording for the card and History:
 * "255 lb × 5 · 2 RIR · extra", or "12 reps" for bodyweight.
 */
export function setValueLabel(s: SetValue, unit: WeightUnit = "lb"): string {
  const weight = setWeightIn(s, unit);
  const value =
    weight === null
      ? `${s.reps} reps`
      : `${formatStoredWeightWithUnit(weight, unit)} × ${s.reps}`;
  const rir = rirSuffix(s.rir);
  return `${value}${rir ? ` ${rir}` : ""}${s.extra ? " · extra" : ""}`;
}

/**
 * The same value in the parts the workout card's set rows draw (GainPeak
 * design.md §3.2, `r3.js` 295–297): the number at 18 / 500, its unit at
 * 13.5 in the secondary color, the reps after "×", and the RIR and extra
 * words. "185 lb × 8", "84 kg × 8", or "12 reps" for bodyweight.
 */
export function setValueParts(
  s: SetValue,
  unit: WeightUnit = "lb",
): {
  lead: string;
  unit: string;
  tail: string;
  suffix: string;
} {
  const rir = rirSuffix(s.rir);
  const suffix = `${rir ? ` ${rir}` : ""}${s.extra ? " · extra" : ""}`;
  const weight = setWeightIn(s, unit);
  return weight === null
    ? { lead: String(s.reps), unit: " reps", tail: "", suffix }
    : {
        lead: formatStoredWeight(weight),
        unit: ` ${unitLabel(unit)}`,
        tail: ` × ${s.reps}`,
        suffix,
      };
}

/** A rep count in words: "1 rep", "5 reps". */
export function repsSpoken(reps: number): string {
  return `${reps} ${reps === 1 ? "rep" : "reps"}`;
}

/** The same set, spoken: "255 pounds, 5 reps", "100 kilograms, 1 rep". */
export function setValueSpoken(
  s: Pick<SetValue, "weightLbs" | "weight" | "reps">,
  unit: WeightUnit = "lb",
): string {
  const weight = setWeightIn(s, unit);
  return weight === null
    ? repsSpoken(s.reps)
    : `${storedWeightSpoken(weight, unit)}, ${repsSpoken(s.reps)}`;
}

/**
 * What VoiceOver hears once a set is saved (Overload 2.0 A6 §10.2 item 4,
 * RD-A6-29): "Set 2 logged, 255 pounds for 5." or, bodyweight, "Set 2
 * logged, 12 reps." The saved values, as the lifter sees them in `unit`.
 */
export function loggedSetAnnouncement(
  setNumber: number,
  s: Pick<SetValue, "weightLbs" | "weight" | "reps">,
  unit: WeightUnit = "lb",
): string {
  const weight = setWeightIn(s, unit);
  return weight === null
    ? `Set ${setNumber} logged, ${repsSpoken(s.reps)}.`
    : `Set ${setNumber} logged, ${storedWeightSpoken(weight, unit)} for ${s.reps}.`;
}
