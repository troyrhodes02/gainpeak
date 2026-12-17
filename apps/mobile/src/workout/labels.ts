import { formatWeight } from "@overload/shared/logging/set-entry";
import { rirSuffix } from "@overload/shared/logging/rir";

type SetValue = {
  weightLbs: number | null;
  reps: number;
  rir: number | null;
  extra: boolean;
};

/**
 * A logged set's visible value, one wording for the card and History:
 * "255 lbs × 5 · 2 RIR · extra", or "12 reps" for bodyweight.
 */
export function setValueLabel(s: SetValue): string {
  const value =
    s.weightLbs === null
      ? `${s.reps} reps`
      : `${formatWeight(s.weightLbs)} lbs × ${s.reps}`;
  const rir = rirSuffix(s.rir);
  return `${value}${rir ? ` ${rir}` : ""}${s.extra ? " · extra" : ""}`;
}

/**
 * The same value in the parts the workout card's set rows draw (GainPeak
 * design.md §3.2, `r3.js` 295–297): the number at 18 / 500, its unit at
 * 13.5 in the secondary color ("lb", A4c RD-U13), the reps after "×", and
 * the RIR and extra words. "185 lb × 8", or "12 reps" for bodyweight.
 */
export function setValueParts(s: SetValue): {
  lead: string;
  unit: string;
  tail: string;
  suffix: string;
} {
  const rir = rirSuffix(s.rir);
  const suffix = `${rir ? ` ${rir}` : ""}${s.extra ? " · extra" : ""}`;
  return s.weightLbs === null
    ? { lead: String(s.reps), unit: " reps", tail: "", suffix }
    : {
        lead: formatWeight(s.weightLbs),
        unit: " lb",
        tail: ` × ${s.reps}`,
        suffix,
      };
}

/** A rep count in words: "1 rep", "5 reps". */
export function repsSpoken(reps: number): string {
  return `${reps} ${reps === 1 ? "rep" : "reps"}`;
}

/** The same set, spoken: "255 pounds, 5 reps" ("1 rep" for one). */
export function setValueSpoken(
  s: Pick<SetValue, "weightLbs" | "reps">,
): string {
  return s.weightLbs === null
    ? repsSpoken(s.reps)
    : `${formatWeight(s.weightLbs)} pounds, ${repsSpoken(s.reps)}`;
}

/**
 * What VoiceOver hears once a set is saved (Overload 2.0 A6 §10.2 item 4,
 * RD-A6-29): "Set 2 logged, 255 pounds for 5." or, bodyweight, "Set 2
 * logged, 12 reps." The saved values, as the lifter entered them.
 */
export function loggedSetAnnouncement(
  setNumber: number,
  s: Pick<SetValue, "weightLbs" | "reps">,
): string {
  return s.weightLbs === null
    ? `Set ${setNumber} logged, ${repsSpoken(s.reps)}.`
    : `Set ${setNumber} logged, ${formatWeight(s.weightLbs)} pounds for ${s.reps}.`;
}
