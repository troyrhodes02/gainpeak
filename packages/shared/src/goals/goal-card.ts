import type {
  ActiveGoalDto,
  GoalBestDto,
  GoalContextDto,
  GoalHistoryDto,
} from "../contracts/goals";
import type { LoadByUnitDto } from "../contracts/units";
import { loadValueIn, weightValueIn } from "../units/dto";
import {
  formatStoredWeight,
  storedWeightSpoken,
  unitLabel,
} from "../units/format";
import type { WeightUnit } from "../units/weight-unit";

/**
 * Goals' shared words (Overload 2.0 A4 spec §11, design.md §8 G1–G2): the
 * GoalCard and the goal pages say the same thing on the web and the iPhone.
 * Every number is the server's (the percent, the best session's e1RM and the
 * target e1RM, all from the one `estimateOneRepMax`); nothing here estimates,
 * rounds a load or compares. Weight Units (A4c design Screen 6): every
 * weight prints in `unit` (pounds by default) from the server's per-unit
 * fields; the percent is the same in either unit.
 */

export const GOALS_COPY = {
  title: "Goals",
  newGoal: "New goal",
  history: "Goal history",
  historyPagesLabel: "Goal history pages",
  emptyTitle: "No goals yet.",
  emptyBody: "Set a weight × reps target for a lift to track it here.",
  historyEmptyTitle: "No goal history yet.",
  historyEmptyBody: "Reached and archived goals appear here.",
  unmeasured: "No performance recorded yet",
  archived: "Archived",
  reached: "Goal reached",
  setNew: "Set a new goal",
  done: "Done",
  exerciseHistory: "Exercise history",
  archiveGoal: "Archive goal",
  best: "Best",
  target: "Target",
  goalSet: "Goal set",
} as const;

/** The ring's centre: the whole percent as one string ("86%"), or "—" (never 0%). */
export function goalRingLabel(percent: number | null): string {
  return percent === null ? "—" : `${percent}%`;
}

/** The ring in words (design.md §17): "86 percent of goal". */
export function goalRingSpoken(percent: number | null): string {
  return percent === null
    ? GOALS_COPY.unmeasured
    : `${percent} percent of goal`;
}

/** The ring's arc, 0–1; an unmeasured goal draws the track only. */
export function goalRingValue(percent: number | null): number {
  return percent === null ? 0 : Math.min(100, Math.max(0, percent)) / 100;
}

/**
 * The card's third line (design.md G1): "e1RM 228 of 263 lb", with the gym
 * for a machine goal ("· Northside Strength"), or "No performance recorded
 * yet" in its place.
 */
export function goalCardMeta(
  g: Pick<
    ActiveGoalDto,
    "best" | "targetE1rm" | "targetE1rmByUnit" | "gymName"
  >,
  unit: WeightUnit = "lb",
): string {
  const measured = g.best
    ? e1rmOfTarget(g, g.best, unit)
    : GOALS_COPY.unmeasured;
  return g.gymName ? `${measured} · ${g.gymName}` : measured;
}

/** "e1RM 228 of 263 lb", in `unit`. */
function e1rmOfTarget(
  g: Pick<ActiveGoalDto, "targetE1rm" | "targetE1rmByUnit">,
  best: GoalBestDto,
  unit: WeightUnit,
): string {
  const current = loadValueIn(best.e1rm, best.e1rmByUnit, unit);
  const target = loadValueIn(g.targetE1rm, g.targetE1rmByUnit, unit);
  return `e1RM ${current} of ${target} ${unitLabel(unit)}`;
}

/** An archived exercise or gym is marked with one neutral tag, never hidden. */
export function goalContextArchived(
  g: Pick<GoalContextDto, "exerciseArchived" | "gymArchived">,
): boolean {
  return g.exerciseArchived || g.gymArchived;
}

/**
 * The whole card as one spoken sentence (design.md §17): "Goal, Barbell
 * Bench Press, 225 pounds for 5, 86 percent of goal, e1RM 228 of 263 lb".
 */
export function goalCardSentence(
  g: ActiveGoalDto,
  unit: WeightUnit = "lb",
): string {
  const target = weightValueIn(
    { weightLbs: g.targetWeightLbs, weight: g.targetWeight },
    unit,
  );
  const parts = [
    `Goal, ${g.exerciseName}`,
    `${storedWeightSpoken(target, unit)} for ${g.targetReps}`,
    goalRingSpoken(g.percent),
  ];
  if (g.best) parts.push(e1rmOfTarget(g, g.best, unit));
  if (g.gymName) parts.push(`at ${g.gymName}`);
  if (g.exerciseArchived) parts.push("exercise archived");
  if (g.gymArchived) parts.push("gym archived");
  return parts.join(", ");
}

/**
 * A goal's heading line (design.md G2): "Barbell Bench Press · Northside
 * Strength · set Nov 2".
 */
export function goalDetailLine(
  g: Pick<GoalContextDto, "exerciseName" | "gymName" | "createdLabel">,
): string {
  return [g.exerciseName, g.gymName, `set ${g.createdLabel}`]
    .filter(Boolean)
    .join(" · ");
}

/** The Best row (design.md G2): "228 lb e1RM · from 180 × 8 · Dec 3". */
export function goalBestLine(
  best: GoalBestDto,
  unit: WeightUnit = "lb",
): string {
  const e1rm = loadValueIn(best.e1rm, best.e1rmByUnit, unit);
  const weight = weightValueIn(best, unit);
  return `${e1rm} ${unitLabel(unit)} e1RM · from ${formatStoredWeight(weight)} × ${best.reps} · ${best.dateLabel}`;
}

/** The Target row: "263 lb e1RM", in `unit` from its per-unit twin. */
export function goalTargetLine(
  targetE1rm: number,
  unit: WeightUnit = "lb",
  byUnit?: LoadByUnitDto,
): string {
  return `${loadValueIn(targetE1rm, byUnit, unit)} ${unitLabel(unit)} e1RM`;
}

/** "Reached Nov 3, 2026" or "Archived Nov 3, 2026". */
export function goalOutcomeLine(
  g: Pick<GoalHistoryDto, "outcome" | "archivedLabel">,
): string {
  return `${g.outcome === "completed" ? "Reached" : "Archived"} ${g.archivedLabel}`;
}

/**
 * A goal-history row (design.md G2, "Exercise · target · outcome"): the
 * title names the lift (and the gym of a machine goal), the subtitle the
 * target and outcome.
 */
export function goalHistoryRow(g: GoalHistoryDto): {
  title: string;
  subtitle: string;
} {
  return {
    title: g.gymName ? `${g.exerciseName} · ${g.gymName}` : g.exerciseName,
    subtitle: `${g.targetLabel} · ${goalOutcomeLine(g)}`,
  };
}

/** The scope footnote under an active goal's numbers (the shipped words). */
export function goalScopeFootnote(g: Pick<GoalContextDto, "gymName">): string {
  return g.gymName
    ? `Only sessions at ${g.gymName} count toward this goal. Epley estimate, same as the trend.`
    : "Best session across all gyms. Epley estimate, same as the trend.";
}
