/**
 * How the exercise history prints a session's sets (Exercise History & PR
 * Intelligence spec §13). Pure and client-safe. Every figure is the logged
 * value as it stands: nothing is rounded except float noise, nothing is
 * inferred (an unrecorded RIR is "–", never 0), and a reps-only set never
 * shows a load.
 */
import { formatRir } from "../logging/rir";
import { formatWeightLbs } from "../logging/weight";
import { storedWeightIn } from "../units/dto";
import type { WeightUnit } from "../units/weight-unit";

/**
 * A printed set. `weightKg` (Weight Units, A4c) is the typed kilograms, or
 * null/absent for a pound entry; a set is printed in `unit` from its typed
 * value or the shared conversion. Sets are grouped by their canonical pounds,
 * so the grouping is the same in either unit.
 */
type PrintedSet = {
  weightLbs: number | null;
  weightKg?: number | null;
  reps: number;
};

/** A load without float noise: 185 → "185", 102.5 → "102.5". */
export const formatLoad: (lbs: number) => string = formatWeightLbs;

function loadIn(s: PrintedSet & { weightLbs: number }, unit: WeightUnit) {
  return formatLoad(
    storedWeightIn({ lbs: s.weightLbs, kg: s.weightKg ?? null }, unit),
  );
}

function groupByLoad(sets: PrintedSet[], unit: WeightUnit): string {
  if (sets.length === 0) return "";
  const first = sets[0];
  if (
    first.weightLbs !== null &&
    sets.every((s) => s.weightLbs === first.weightLbs)
  ) {
    return `${loadIn(first as PrintedSet & { weightLbs: number }, unit)} × ${sets.map((s) => s.reps).join(" · ")}`;
  }
  return sets
    .map((s) =>
      s.weightLbs === null
        ? String(s.reps)
        : `${loadIn(s as PrintedSet & { weightLbs: number }, unit)} × ${s.reps}`,
    )
    .join(" · ");
}

/**
 * One session's sets: `185 × 10 · 10 · 9` when every working set used the
 * same load, `185 × 8 · 190 × 7` when it changed, extra sets after ` + `.
 * Reps-only lifts: `20 · 20 reps` (`20 · 20 + 15 reps` with an extra set).
 */
export function formatSetLine(
  row: { workingSets: PrintedSet[]; extraSets: PrintedSet[] },
  externalLoad: boolean,
  unit: WeightUnit = "lb",
): string {
  if (!externalLoad) {
    const reps = (sets: PrintedSet[]) => sets.map((s) => s.reps).join(" · ");
    const main = reps(row.workingSets);
    const extra = row.extraSets.length ? reps(row.extraSets) : "";
    return `${[main, extra].filter(Boolean).join(" + ")} reps`;
  }
  const main = groupByLoad(row.workingSets, unit);
  const extra = groupByLoad(row.extraSets, unit);
  return [main, extra].filter(Boolean).join(" + ");
}

/** `RIR 2 · 1 · –` for the working sets, or null when none was recorded. */
export function formatRirLine(
  workingSets: { rir: number | null }[],
): string | null {
  if (!workingSets.some((s) => s.rir !== null)) return null;
  return `RIR ${workingSets.map((s) => (s.rir === null ? "–" : formatRir(s.rir))).join(" · ")}`;
}
