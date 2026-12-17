/**
 * Edit workout's draft (Workout Corrections & Recovery, OVE-320): the rules
 * both clients use to hold a finished workout's draft and turn it into the
 * edits Save changes sends. Pure; no React, no I/O.
 */
import type { LoggedWorkoutDetailDto } from "../contracts/logging";
import type { WorkoutEdit } from "../contracts/requests";
import type { MuscleGroupValue } from "../exercises/taxonomy";
import type { WeightDto, WeightInput } from "../contracts/units";
import { setWeightIn } from "../units/dto";
import type { WeightUnit } from "../units/weight-unit";
import { checkLoggedReps } from "./reps";
import { checkWeight } from "./weight";
import { nextDraftSetNumber } from "./corrections";

export type DraftValues = { weight: string; reps: string; rir: number | null };
export type DraftSet = DraftValues & {
  key: string;
  loggedSetId: string | null;
  setNumber: number;
  original: DraftValues | null;
  /**
   * Weight Units: the stored weight of a saved set, as the server sent it
   * (unit-aware reads only). A weight left as shown is sent back exactly as
   * it was entered, in its own unit, so it is never rewritten (A4c §10.3).
   */
  stored?: WeightDto | null;
};
export type DraftExercise = {
  key: string;
  /** Null for an exercise added in this draft. */
  loggedExerciseId: string | null;
  exerciseId: string;
  /** What it was when the page loaded; null for an added one. */
  original: {
    exerciseId: string;
    name: string;
    requiresExternalWeight: boolean;
  } | null;
  name: string;
  primaryMuscle: MuscleGroupValue | null;
  requiresExternalWeight: boolean;
  /** Null for an open-ended (Wing-It) exercise. */
  plannedSets: number | null;
  notDone: boolean;
  archived: boolean;
  /**
   * Overload 2.0 A3b: added to a planned workout (this workout only), either
   * earlier or in this draft. Never on a Wing-It workout's exercise.
   */
  added?: boolean;
  sets: DraftSet[];
};

export type RowErrors = { weight?: string; reps?: string; row?: string };

const asNumber = (v: string) => (v.trim() === "" ? Number.NaN : Number(v));
const blank = (s: DraftValues) =>
  s.weight.trim() === "" && s.reps.trim() === "";
const sameWeight = (a: string, b: string) =>
  a.trim() === "" && b.trim() === "" ? true : asNumber(a) === asNumber(b);
/** A saved row's weight is still what the page loaded. */
const weightUntouched = (s: DraftSet) =>
  s.original !== null && sameWeight(s.weight, s.original.weight);
const sameValues = (a: DraftValues, b: DraftValues) =>
  sameWeight(a.weight, b.weight) &&
  asNumber(a.reps) === asNumber(b.reps) &&
  a.rir === b.rir;

/**
 * The draft as the page loaded it. Weight Units: weights are shown in `unit`
 * (pounds by default), from the server's per-unit fields.
 */
export function initialDraft(
  detail: LoggedWorkoutDetailDto,
  unit: WeightUnit = "lb",
): DraftExercise[] {
  return detail.exercises.map((ex) => ({
    key: ex.loggedExerciseId,
    loggedExerciseId: ex.loggedExerciseId,
    exerciseId: ex.exerciseId,
    original: {
      exerciseId: ex.exerciseId,
      name: ex.performedName,
      requiresExternalWeight: ex.requiresExternalWeight,
    },
    name: ex.performedName,
    primaryMuscle: ex.primaryMuscle ?? null,
    requiresExternalWeight: ex.requiresExternalWeight,
    plannedSets: ex.openEnded ? null : ex.plannedSets,
    notDone: ex.skipped,
    archived: ex.archived,
    added: ex.added === true,
    sets: ex.sets.map((s) => {
      const weight = setWeightIn(s, unit);
      const values = {
        weight: weight === null ? "" : String(weight),
        reps: String(s.reps),
        rir: s.rir,
      };
      return {
        key: s.loggedSetId,
        loggedSetId: s.loggedSetId,
        setNumber: s.setNumber,
        ...values,
        original: values,
        ...(s.weight !== undefined ? { stored: s.weight } : {}),
      };
    }),
  }));
}

export function isEdited(s: DraftSet): boolean {
  return s.original !== null && !sameValues(s, s.original);
}

/** A new row left empty after the last filled one is simply not saved. */
export function ignoredBlank(ex: DraftExercise, i: number): boolean {
  const s = ex.sets[i]!;
  if (s.loggedSetId || !blank(s)) return false;
  return ex.sets.slice(i + 1).every((t) => !t.loggedSetId && blank(t));
}

/** The shared field rules, for a new or changed row (design §6.6). */
export function rowErrors(
  ex: DraftExercise,
  i: number,
  unit: WeightUnit = "lb",
): RowErrors | null {
  const s = ex.sets[i]!;
  if (s.loggedSetId && !isEdited(s)) return null;
  if (ignoredBlank(ex, i)) return null;
  const errors: RowErrors = {};
  // A saved weight left as shown is sent back as it was entered (Weight
  // Units), so it is not checked again in the shown unit.
  if (ex.requiresExternalWeight && !weightUntouched(s)) {
    const w = checkWeight(asNumber(s.weight), unit);
    if (!w.ok) errors.weight = w.message;
  }
  const r = checkLoggedReps(asNumber(s.reps));
  if (!r.ok) errors.reps = r.message;
  return Object.keys(errors).length > 0 ? errors : null;
}

/** The draft as the edits Save changes sends (spec §8). */
export function buildEdits(
  draft: DraftExercise[],
  /**
   * Weight Units: the unit the draft's weights were typed in. With it, every
   * weight travels as `weight: { value, unit }` (a saved weight left as
   * shown goes back exactly as it was entered); without it, the shipped
   * `weightLbs`.
   */
  unit?: WeightUnit,
): WorkoutEdit[] {
  const edits: WorkoutEdit[] = [];
  const weightOf = (
    ex: DraftExercise,
    s: DraftSet,
  ): { weightLbs: number | null } | { weight: WeightInput | null } => {
    if (unit === undefined) {
      return {
        weightLbs: ex.requiresExternalWeight ? asNumber(s.weight) : null,
      };
    }
    if (!ex.requiresExternalWeight) return { weight: null };
    if (s.stored && weightUntouched(s)) {
      return {
        weight: { value: s.stored[s.stored.unit], unit: s.stored.unit },
      };
    }
    return { weight: { value: asNumber(s.weight), unit } };
  };
  const values = (ex: DraftExercise, s: DraftSet) => ({
    ...weightOf(ex, s),
    reps: asNumber(s.reps),
    rir: s.rir,
  });
  for (const ex of draft) {
    const filled = ex.sets.filter(
      (s, i) => !s.loggedSetId && !ignoredBlank(ex, i),
    );
    if (ex.loggedExerciseId === null) {
      if (filled.length === 0) continue; // an added exercise left empty
      edits.push({ kind: "add_exercise", exerciseId: ex.exerciseId });
      for (const s of filled) {
        edits.push({
          kind: "add_set",
          exerciseId: ex.exerciseId,
          setNumber: s.setNumber,
          ...values(ex, s),
        });
      }
      continue;
    }
    if (ex.original && ex.exerciseId !== ex.original.exerciseId) {
      edits.push({
        kind: "change_exercise",
        loggedExerciseId: ex.loggedExerciseId,
        exerciseId: ex.exerciseId,
      });
    }
    for (const s of ex.sets) {
      if (s.loggedSetId && isEdited(s)) {
        edits.push({
          kind: "edit_set",
          loggedSetId: s.loggedSetId,
          ...values(ex, s),
        });
      }
    }
    for (const s of filled) {
      edits.push({
        kind: "add_set",
        loggedExerciseId: ex.loggedExerciseId,
        setNumber: s.setNumber,
        ...values(ex, s),
      });
    }
  }
  return edits;
}

/** New rows numbered in order after a removal, so the draft never has a gap. */
export function renumberNew(ex: DraftExercise): DraftSet[] {
  const taken = ex.sets.filter((s) => s.loggedSetId).map((s) => s.setNumber);
  return ex.sets.map((s) => {
    if (s.loggedSetId) return s;
    const n = nextDraftSetNumber(ex.plannedSets, taken);
    taken.push(n);
    return { ...s, setNumber: n };
  });
}
