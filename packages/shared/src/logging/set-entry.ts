import { formatMonthDay } from "../plan/calendar";
import { formatRepTarget } from "../plan/rep-target";
import { formatWeightLbs } from "./weight";
import type { WeightDto, WeightInput } from "../contracts/units";
import { setWeightIn, weightValueIn } from "../units/dto";
import { formatStoredWeight, storedWeightSpoken } from "../units/format";
import type { WeightUnit } from "../units/weight-unit";

/**
 * Set-entry rules for the exercise logging card (Faster Logging UX spec §5,
 * §11.4; Resolved Decisions R4–R7, R11–R12). Everything here is derived from
 * the server's records plus nothing else, so the card can never show a set as
 * logged that isn't, and an offered weight is never more than a starting value
 * in a box: only a Log set press writes, through logSetAction.
 *
 * Pure module (no Prisma, no server-only import) so the client card can use it.
 */

export type CardSet = {
  setNumber: number;
  weightLbs: number | null;
  /** Weight Units (A4c §11.3): the weight in both units, on a unit-aware read. */
  weight?: WeightDto | null;
  reps: number | null;
  saved: boolean;
  extra: boolean;
};

/**
 * The one set with inputs (R4): the lowest planned set with no logged row,
 * in set order; once every planned set is logged, the pending extra row (after
 * Add set), else none.
 */
export function activeSetNumber(
  sets: readonly CardSet[],
  plannedSets: number,
  pendingExtra: number | null,
): number | null {
  const logged = new Set(sets.filter((s) => s.saved).map((s) => s.setNumber));
  for (let n = 1; n <= plannedSets; n++) if (!logged.has(n)) return n;
  return pendingExtra !== null && !logged.has(pendingExtra)
    ? pendingExtra
    : null;
}

export type Offer = {
  /** The offered weight's canonical pounds. */
  weightLbs: number;
  /**
   * Weight Units (A4c design Screen 3): the offered weight in the unit the
   * box is typed in, present when `offerFor` was given a unit: exact when it
   * was typed in that unit, the shared conversion otherwise. Without it the
   * offer is in pounds (`weightLbs`), as shipped. Read it with `offerValue`.
   */
  value?: number;
  /**
   * Weight Units (RD-E-112): the offered weight exactly as it was entered,
   * present when `offerFor` was given a unit. A box left showing the offer
   * sends this, never `value` in the viewer's unit, so 180 lb shown as
   * 81.65 kg is stored as 180 lb, not 180.01 lb. A previous set and last
   * time's weight give their own entered unit and value; a machine's
   * baseline (a pound median, typed in no unit) gives its pounds.
   */
  entered?: WeightInput;
  source:
    | { kind: "previous_set"; setNumber: number }
    | { kind: "working_weight"; fromBaseline: boolean };
};

/**
 * A weight as it was entered (RD-E-112): its own unit and exact value when
 * the read carries one (a set, or last time's set), else its canonical
 * pounds (a legacy read, or a machine's baseline, which is a pound median).
 */
function enteredOf(
  weightLbs: number,
  weight: WeightDto | null | undefined,
): WeightInput {
  return weight
    ? { value: weight[weight.unit], unit: weight.unit }
    : { value: weightLbs, unit: "lb" };
}

/**
 * The weight offered to the active row (R6). Bodyweight: never. Otherwise the
 * weight of the highest-numbered logged set in this card ("same as set N"),
 * else the working weight ("last time"), else nothing — no number is invented.
 * Reps are never offered (R7).
 */
export function offerFor(
  args: {
    requiresExternalWeight: boolean;
    sets: readonly CardSet[];
    workingWeightLbs: number | null;
    /** Weight Units: the working weight in both units (unit-aware reads). */
    workingWeight?: WeightDto | null;
    /** The working weight is this gym's baseline (a machine or cable). */
    workingWeightFromBaseline?: boolean;
  },
  unit?: WeightUnit,
): Offer | null {
  if (!args.requiresExternalWeight) return null;
  const valueIn = (
    weightLbs: number,
    weight: WeightDto | null | undefined,
    entered: WeightInput,
  ) =>
    unit === undefined
      ? {}
      : { value: weightValueIn({ weightLbs, weight }, unit), entered };
  const latest = args.sets
    .filter((s) => s.saved && s.weightLbs !== null)
    .reduce<CardSet | null>(
      (best, s) => (best === null || s.setNumber > best.setNumber ? s : best),
      null,
    );
  if (latest && latest.weightLbs !== null) {
    return {
      weightLbs: latest.weightLbs,
      ...valueIn(
        latest.weightLbs,
        latest.weight,
        enteredOf(latest.weightLbs, latest.weight),
      ),
      source: { kind: "previous_set", setNumber: latest.setNumber },
    };
  }
  if (args.workingWeightLbs !== null && args.workingWeightLbs > 0) {
    return {
      weightLbs: args.workingWeightLbs,
      ...valueIn(
        args.workingWeightLbs,
        args.workingWeight,
        enteredOf(args.workingWeightLbs, args.workingWeight),
      ),
      source: {
        kind: "working_weight",
        fromBaseline: args.workingWeightFromBaseline ?? false,
      },
    };
  }
  return null;
}

/**
 * The caption under an offered weight: "same as set 2", "last time", or —
 * when the offer is a machine/cable's gym baseline, which only moves on a
 * large deviation and so can differ from the last session — "working weight"
 * (R27).
 */
export function offerCaption(offer: Offer): string {
  if (offer.source.kind === "previous_set") {
    return `same as set ${offer.source.setNumber}`;
  }
  return offer.source.fromBaseline ? "working weight" : "last time";
}

/** The offered number for the box: its `value`, else its pounds. */
export function offerValue(offer: Offer): number {
  return offer.value ?? offer.weightLbs;
}

/**
 * What a Log set press sends for the weight (RD-E-112). A box that still
 * reads the offer (left untouched, or stepped away and back) sends the offer
 * as it was entered; anything else the lifter put in the box is sent as
 * typed, in the box's unit.
 */
export function weightToSend(
  offer: Offer | null,
  boxValue: number,
  unit: WeightUnit,
): WeightInput {
  if (offer?.entered && boxValue === offerValue(offer)) return offer.entered;
  return { value: boxValue, unit };
}

/** A weight as the lifter writes it: 185, 182.5 (no trailing zeros). */
export const formatWeight: (weightLbs: number) => string = formatWeightLbs;

/** A set's weight as printed in `unit` (bodyweight sets have none). */
type SummarySet = {
  weightLbs: number | null;
  weight?: WeightDto | null;
  reps: number;
};

function printedWeight(s: SummarySet, unit: WeightUnit): string {
  return formatStoredWeight(setWeightIn(s, unit) as number);
}

/**
 * "185 × 8, 8, 7" when every set used one weight; "185 × 8, 190 × 6, 190 × 5"
 * when it changed; "18, 15 reps" for bodyweight (no weight at all). Weights
 * print in `unit` (pounds by default); sets are grouped by their canonical
 * pounds, so the grouping is the same in either unit.
 */
export function formatSetSummary(
  sets: readonly SummarySet[],
  unit: WeightUnit = "lb",
): string {
  if (sets.length === 0) return "";
  if (sets.every((s) => s.weightLbs === null)) {
    return `${sets.map((s) => s.reps).join(", ")} reps`;
  }
  const first = sets[0].weightLbs;
  if (first !== null && sets.every((s) => s.weightLbs === first)) {
    return `${printedWeight(sets[0], unit)} × ${sets.map((s) => s.reps).join(", ")}`;
  }
  return sets
    .map((s) =>
      s.weightLbs === null
        ? `${s.reps} reps`
        : `${printedWeight(s, unit)} × ${s.reps}`,
    )
    .join(", ");
}

/**
 * The card's context line (R12): "Last time · Oct 13 · 185 × 8, 8, 7";
 * "Last time here · …" for a machine or cable; with nothing in scope, "First
 * time on this at Downtown Gym." (gym-variable) or "First time logging this.".
 */
export function formatPreviousPerformance(args: {
  previous: {
    dateIso: string;
    gymScoped: boolean;
    sets: readonly SummarySet[];
    /** The workout it was logged in (Prescription-Aware Intelligence). */
    sessionName?: string | null;
  } | null;
  isGymVariable: boolean;
  gymName: string | null;
  referenceIso: string;
  /** Weight Units: the unit the sets print in (pounds by default). */
  unit?: WeightUnit;
}): string {
  const { previous } = args;
  if (!previous) {
    return args.isGymVariable && args.gymName
      ? `First time on this at ${args.gymName}.`
      : "First time logging this.";
  }
  // "Last time in Push": the recurring workout the number came from. A
  // workout with no session keeps the older wording.
  const label = previous.sessionName
    ? `Last time in ${previous.sessionName}`
    : previous.gymScoped
      ? "Last time here"
      : "Last time";
  const date = formatMonthDay(previous.dateIso, args.referenceIso);
  return `${label} · ${date} · ${formatSetSummary(previous.sets, args.unit)}`;
}

type CardPerformance = {
  dateIso: string;
  gymScoped: boolean;
  sets: readonly SummarySet[];
  sessionName: string | null;
  repRange: { min: number; max: number };
};

/**
 * The card's context lines (Prescription-Aware Intelligence design Screen 1):
 *
 *   - this workout's comparable last time → "Last time in Push · Nov 8 · …";
 *   - otherwise, when something else exists → "Nothing logged in Upper at 6–8
 *     reps yet." (or "… for a deload week yet.") plus a quieter reference
 *     line "For reference: Push · 3–5 reps · Nov 8 · …";
 *   - otherwise the existing first-time line.
 *
 * The reference is display-only: it never sets the weight box. One function so
 * the web card and the native card say the same words.
 */
export function formatCardContext(args: {
  previous: CardPerformance | null;
  reference: CardPerformance | null;
  /** Today's workout name ("Upper"). */
  workoutName: string;
  plannedRepRange: { min: number; max: number };
  scheduledDeloadWeek: boolean;
  isGymVariable: boolean;
  gymName: string | null;
  referenceIso: string;
  /** Weight Units: the unit the sets print in (pounds by default). */
  unit?: WeightUnit;
}): { line: string; reference: string | null } {
  if (args.previous || !args.reference) {
    return {
      line: formatPreviousPerformance({
        previous: args.previous,
        isGymVariable: args.isGymVariable,
        gymName: args.gymName,
        referenceIso: args.referenceIso,
        unit: args.unit,
      }),
      reference: null,
    };
  }
  const line = args.scheduledDeloadWeek
    ? `Nothing logged in ${args.workoutName} for a deload week yet.`
    : `Nothing logged in ${args.workoutName} at ${formatRepTarget(
        args.plannedRepRange.min,
        args.plannedRepRange.max,
      )} reps yet.`;
  const r = args.reference;
  const where = r.sessionName ?? "Another workout";
  const reps = formatRepTarget(r.repRange.min, r.repRange.max);
  const date = formatMonthDay(r.dateIso, args.referenceIso);
  return {
    line,
    reference: `For reference: ${where} · ${reps} reps · ${date} · ${formatSetSummary(r.sets, args.unit)}`,
  };
}

/**
 * A logged row's spoken name: "Set 2, 185 pounds, 8 reps, logged. Correct
 * this set", or "Set 2, 18 reps, …" for bodyweight; in `unit` (pounds by
 * default).
 */
export function loggedRowLabel(
  set: {
    setNumber: number;
    weightLbs: number | null;
    weight?: WeightDto | null;
    reps: number;
  },
  /** Spoken after the values when present, e.g. "2 reps in reserve". */
  detail?: string | null,
  unit: WeightUnit = "lb",
): string {
  const weight = setWeightIn(set, unit);
  const value =
    weight === null
      ? `${set.reps} reps`
      : `${storedWeightSpoken(weight, unit)}, ${set.reps} reps`;
  const extra = detail ? `, ${detail}` : "";
  return `Set ${set.setNumber}, ${value}${extra}, logged. Correct this set`;
}
