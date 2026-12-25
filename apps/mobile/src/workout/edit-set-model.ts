import type {
  LoggedWorkoutDetailDto,
  WorkoutDto,
} from "@overload/shared/contracts/logging";
import type { EditLoggedSetRequest } from "@overload/shared/contracts/requests";
import type { WeightDto, WeightInput } from "@overload/shared/contracts/units";
import { formatWeight } from "@overload/shared/logging/set-entry";
import { setWeightIn } from "@overload/shared/units/dto";
import { formatStoredWeightWithUnit } from "@overload/shared/units/format";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { parseWeightText } from "./card-model";

/** One saved set as the edit sheet needs it: the server's stored values. */
export type EditableSet = {
  loggedSetId: string;
  setNumber: number;
  exerciseName: string;
  /** False for a bodyweight lift: reps only, and no weight is ever sent. */
  requiresExternalWeight: boolean;
  weightLbs: number | null;
  /**
   * Weight Units (A4c §11.3): the stored weight in both units and the unit
   * it was typed in, when the server sent it.
   */
  weight?: WeightDto | null;
  reps: number;
  /** Null: not recorded (never 0). */
  rir: number | null;
  /** The workout's date when opened from History; null from the workout. */
  dateIso: string | null;
};

/**
 * The stored set to correct, from the read the opening screen already holds:
 * the workout (its cards) or the logged workout (its record). Null when that
 * read has no such saved set. No I/O, and nothing here is a training rule.
 */
export function findEditableSet(
  source: WorkoutDto | LoggedWorkoutDetailDto,
  loggedSetId: string,
): EditableSet | null {
  // The workout read (cards), told apart by a field only it carries. (The
  // record deliberately has no `status`: TestFlight 1.0.0 (2) tests for it.)
  if ("gymLocked" in source) {
    for (const card of source.exercises) {
      const set = card.sets.find(
        (s) => s.saved && s.loggedSetId === loggedSetId && s.reps !== null,
      );
      if (set) {
        return {
          loggedSetId,
          setNumber: set.setNumber,
          exerciseName: card.performedExerciseName,
          requiresExternalWeight: card.requiresExternalWeight,
          weightLbs: set.weightLbs,
          ...(set.weight !== undefined ? { weight: set.weight } : {}),
          reps: set.reps as number,
          rir: set.rir,
          dateIso: null,
        };
      }
    }
    return null;
  }
  for (const exercise of source.exercises) {
    const set = exercise.sets.find((s) => s.loggedSetId === loggedSetId);
    if (set) {
      return {
        loggedSetId,
        setNumber: set.setNumber,
        exerciseName: exercise.performedName,
        requiresExternalWeight: exercise.requiresExternalWeight,
        weightLbs: set.weightLbs,
        ...(set.weight !== undefined ? { weight: set.weight } : {}),
        reps: set.reps,
        rir: set.rir,
        dateIso: source.dateIso,
      };
    }
  }
  return null;
}

type StoredSet = Pick<EditableSet, "weightLbs" | "weight">;

/**
 * Weight Units (A4c design Screen 4; GainPeak RD-E-104): the weight box opens
 * on the stored set in the account's unit: exact when it was typed in that
 * unit, the server's conversion otherwise (225 lb reads 102.06 kg). Empty
 * for a bodyweight set.
 */
export function editSetPrefill(original: StoredSet, unit: WeightUnit): string {
  const shown = setWeightIn(original, unit);
  return shown === null ? "" : formatWeight(shown);
}

/** The weight box still reads the stored weight (in `unit`). */
export function weightUntouched(
  original: StoredSet,
  text: string,
  unit: WeightUnit,
): boolean {
  const shown = setWeightIn(original, unit);
  return shown !== null && parseWeightText(text) === shown;
}

/** The stored weight exactly as it was entered, in its own unit. */
export function enteredWeight(
  original: StoredSet & { weightLbs: number },
): WeightInput {
  return original.weight
    ? {
        value: original.weight[original.weight.unit],
        unit: original.weight.unit,
      }
    : { value: original.weightLbs, unit: "lb" };
}

/**
 * "Logged as 225 lb" (A4c design Screen 4): under the weight box while it
 * still reads a set that was typed in the other unit; null otherwise.
 */
export function loggedAsLine(
  original: StoredSet,
  text: string,
  unit: WeightUnit,
): string | null {
  const stored = original.weight;
  if (!stored || stored.unit === unit) return null;
  if (!weightUntouched(original, text, unit)) return null;
  return `Logged as ${formatStoredWeightWithUnit(stored[stored.unit], stored.unit)}`;
}

/**
 * The correction to send (Pitch 21f RD-9, RD-15). A bodyweight lift sends no
 * weight at all. `rir` is sent only when the lifter changed it (null when
 * cleared), so correcting a weight can never erase a stored RIR. Weight
 * Units (A4c RD-U8): the weight always travels with its unit; a weight left
 * as shown is the stored one exactly as it was entered (RD-E-104), so the
 * server's unchanged check keeps the set as stored.
 */
export function editSetBody(
  original: Pick<EditableSet, "requiresExternalWeight" | "rir">,
  draft: { weight: WeightInput | null; reps: number; rir: number | null },
): EditLoggedSetRequest {
  return {
    ...(original.requiresExternalWeight ? { weight: draft.weight } : {}),
    reps: draft.reps,
    ...(draft.rir !== original.rir ? { rir: draft.rir } : {}),
  };
}

/** Has anything the sheet can change been changed? */
export function editSetChanged(
  original: Pick<
    EditableSet,
    "requiresExternalWeight" | "weightLbs" | "weight" | "reps" | "rir"
  >,
  draft: { weightText: string; reps: number; rir: number | null },
  unit: WeightUnit,
): boolean {
  return (
    draft.reps !== original.reps ||
    draft.rir !== original.rir ||
    (original.requiresExternalWeight &&
      !weightUntouched(original, draft.weightText, unit))
  );
}
