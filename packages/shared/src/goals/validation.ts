/**
 * Goal input validation (Goals spec §12; R2, R62). A goal is an exercise, an
 * optional gym, a target weight, and target reps — nothing else is read, so no
 * date, note, e1RM, or percent can ever be submitted. Limits mirror LoggedSet
 * (weight > 0 and ≤ 9999.99 lb; reps a whole number 1–1000).
 */
import { LOGGED_REPS_MAX } from "../logging/reps";
import { checkWeight, WEIGHT_LBS_MAX } from "../logging/weight";
import { kgToLbs } from "../units/convert";
import { isWeightUnit, WEIGHT_UNIT_MESSAGE } from "../units/weight-unit";

/** Same storable limit as a logged set (one shared rule, OVE-135). */
export const GOAL_WEIGHT_MAX_LBS = WEIGHT_LBS_MAX;
/** The same upper bound as a logged set's reps (one rule, Pitch 21b). */
export const GOAL_REPS_MAX = LOGGED_REPS_MAX;

export type GoalInput = {
  exerciseId: string;
  gymId: string | null;
  /** The canonical pound target: what every progress check reads. */
  targetWeightLbs: number;
  /**
   * Weight Units (A4c §9.1): the target kilograms exactly as typed, or null
   * when it was typed in pounds. When set, `targetWeightLbs` is
   * `kgToLbs(targetWeightKg)` (9y's CHECK pins the pair).
   */
  targetWeightKg: number | null;
  targetReps: number;
};

export type RawGoalInput = {
  exerciseId?: unknown;
  gymId?: unknown;
  targetWeightLbs?: unknown;
  /**
   * Weight Units (A4c RD-U8): `{ value, unit }`, the typed target with its
   * unit. When present it wins over `targetWeightLbs`; the account's
   * preference is never used to read a number.
   */
  targetWeight?: unknown;
  targetReps?: unknown;
};

export const GOAL_FIELD_ERRORS = {
  exerciseId: "Pick an active exercise.",
  targetWeightLbs: "Enter a weight above 0.",
  targetReps: "Enter whole reps, 1 or more.",
} as const;

/** A number from a number or a non-empty numeric string; NaN otherwise. */
function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v !== "string") return Number.NaN;
  const t = v.trim();
  if (t === "" || !/^[+-]?(\d+\.?\d*|\.\d+)$/.test(t)) return Number.NaN;
  return Number(t);
}

export function parseGoalInput(
  raw: RawGoalInput,
):
  | { ok: true; value: GoalInput }
  | { ok: false; details: Record<string, string> } {
  const details: Record<string, string> = {};

  const exerciseId =
    typeof raw.exerciseId === "string" ? raw.exerciseId.trim() : "";
  if (!exerciseId) details.exerciseId = GOAL_FIELD_ERRORS.exerciseId;

  const gymRaw = typeof raw.gymId === "string" ? raw.gymId.trim() : "";
  const gymId = gymRaw.length > 0 ? gymRaw : null;

  // The typed target and its unit: `targetWeight` when sent (A4c RD-U8),
  // else the legacy pound field.
  let weight = Number.NaN;
  let unit: "lb" | "kg" = "lb";
  let weightField: "targetWeight" | "targetWeightLbs" = "targetWeightLbs";
  if (raw.targetWeight !== undefined) {
    weightField = "targetWeight";
    const typed = raw.targetWeight;
    if (
      typeof typed === "object" &&
      typed !== null &&
      isWeightUnit((typed as { unit?: unknown }).unit)
    ) {
      unit = (typed as { unit: "lb" | "kg" }).unit;
      weight = toNumber((typed as { value?: unknown }).value);
    } else if (typeof typed === "object" && typed !== null) {
      details.targetWeight = WEIGHT_UNIT_MESSAGE;
    }
  } else {
    weight = toNumber(raw.targetWeightLbs);
  }
  // The shared weight rule (OVE-135 / audit F-D3): above 0, at most 9,999.99
  // lb or 4,535.92 kg, at most two decimal places, each with its own message.
  if (!details[weightField]) {
    const checkedWeight = checkWeight(weight, unit);
    if (!checkedWeight.ok) details[weightField] = checkedWeight.message;
  }

  const reps = toNumber(raw.targetReps);
  if (!Number.isInteger(reps) || reps < 1 || reps > GOAL_REPS_MAX)
    details.targetReps = GOAL_FIELD_ERRORS.targetReps;

  if (Object.keys(details).length > 0) return { ok: false, details };
  return {
    ok: true,
    value: {
      exerciseId,
      gymId,
      targetWeightLbs: unit === "kg" ? kgToLbs(weight) : weight,
      targetWeightKg: unit === "kg" ? weight : null,
      targetReps: reps,
    },
  };
}
