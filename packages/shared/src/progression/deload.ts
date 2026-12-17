/**
 * Scheduled-deload helpers (spec §11a; Resolved Decisions R32–R36, R41).
 *
 * The SCHEDULED deload is mesocycle-wide planned recovery, entirely separate
 * from the reactive per-exercise Deload call. These pure helpers decide whether
 * an occurrence's effective week is a scheduled-deload week and what reduced
 * load to suggest. Pure module — no Prisma, no React.
 */
import type { WeightUnit } from "../units/weight-unit";
import { SCHEDULED_DELOAD_FACTOR, loadStep } from "./config";

/**
 * A scheduled deload falls on every Nth mesocycle week (weeks N, 2N, 3N…),
 * matching Mesocycle.deloadEveryWeeks (R33). Week is the effective occurrence
 * week (R41), 1-based. Returns false for a zero/absent cadence.
 */
export function isScheduledDeloadWeek(
  week: number,
  deloadEveryWeeks: number,
): boolean {
  if (!Number.isInteger(week) || week < 1) return false;
  if (!Number.isInteger(deloadEveryWeeks) || deloadEveryWeeks < 1) return false;
  return week % deloadEveryWeeks === 0;
}

/**
 * The suggested scheduled-deload working load: 90% of the normal working-weight
 * context, rounded DOWN to the nearest load step (R33, R35). Rounding down
 * guarantees the suggestion never exceeds the raw 90% target, so a deload never
 * accidentally prescribes more than intended.
 *
 *   200 → 180, 185 → 166.5 → 165, 100 → 90.
 *
 * In kilograms (A4c RD-U6) the base is the working weight in kg and the step
 * is 2.5 kg: 100 kg → 90 kg, 102.06 kg → 91.854 → 90 kg. Pounds by default,
 * so every shipped caller keeps its arithmetic.
 *
 * The caller supplies the base (gym baseline for gym-variable, latest working
 * weight otherwise); if no base exists the caller omits the number (R36).
 */
export function scheduledDeloadLoad(
  base: number,
  unit: WeightUnit = "lb",
): number {
  const step = loadStep(unit);
  const reduced = base * SCHEDULED_DELOAD_FACTOR;
  return Math.floor(reduced / step) * step;
}
