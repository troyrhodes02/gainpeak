import "server-only";
import { readWorkingWeights } from "@/lib/gyms/baselines";
import { planSnapshot } from "@/lib/logging/snapshot";
import type { Account } from "@/lib/data/account";
import type { AccountClient, AccountTx } from "@/lib/data/account-db";
import type { RequestEntitlement } from "@/lib/entitlements/resolve";
import { isGymVariable } from "@overload/shared/exercises/gym-variable";
import { requiresExternalWeight } from "@overload/shared/exercises/loading-mode";
import type { EquipmentValue } from "@overload/shared/exercises/taxonomy";
import { toIsoDate } from "@overload/shared/plan/calendar";
import { MIN_QUALIFYING_SESSIONS } from "@overload/shared/progression/config";
import {
  bestRecordSet,
  recordPopulation,
  type HistoryRow,
} from "@overload/shared/progression/history";
import { newBestOf } from "@overload/shared/progression/spotlight";
import type {
  LoggedExerciseListDto,
  LoggedExerciseListItemDto,
} from "@overload/shared/contracts/exercise-history";
import type { NewBestSetDto } from "@overload/shared/contracts/logging";
import { weightDtoOrNull } from "@overload/shared/units/dto";
import { nullableWeightField, weightViewOf } from "@/lib/units/view";
import { exerciseHistoryHref } from "./history-href";
import { getExerciseListCalls } from "./list-calls";
import { strengthFactsOf, type LoggedExerciseFacts } from "./strength-rows";

/**
 * Overload 2.0 A4 — History → Exercises and the new-best-set facts (spec
 * §6.1, §6.4; RD-A4-2, RD-A4-8). Owner-only reads on the acting account's
 * scoped client, computed on read; nothing is stored.
 *
 * Every set is read through `strengthFactsOf`, and every best set through
 * `recordPopulation` and `bestRecordSet` (`newBestOf`), exactly as the
 * exercise page's records and the Today Spotlight read them, so a lift's
 * best here is always the page's. No ungated progression builder is used
 * (progression-gate-guards.test.ts): the only Pro value, the call tag, comes
 * from the gated `getExerciseListCalls`.
 *
 * History never hides an archived exercise: no read here filters
 * `deletedAt` (CLAUDE.md, the logged-history invariants).
 */

type ExerciseFields = {
  id: string;
  name: string;
  deletedAt: Date | null;
  equipmentType: EquipmentValue;
};

type FactRow = LoggedExerciseFacts & {
  exerciseId: string;
  loggedSessionId: string;
  finished: boolean;
  /** The prescription copied when the workout started (`planSnapshot`). */
  targetRepMin: number | null;
  targetRepMax: number | null;
};

const factSelect = {
  id: true,
  exerciseId: true,
  gymId: true,
  plannedSets: true,
  targetRepMin: true,
  targetRepMax: true,
  loggedSessionId: true,
  sets: {
    orderBy: { setNumber: "asc" },
    select: {
      id: true,
      setNumber: true,
      weightLbs: true,
      weightKg: true,
      reps: true,
      rir: true,
    },
  },
  loggedSession: {
    select: {
      status: true,
      scheduledFor: true,
      mesocycle: { select: { startDate: true, deloadEveryWeeks: true } },
    },
  },
} as const;

const toHistoryRow = (r: FactRow): HistoryRow => {
  const { perf, extraSets } = strengthFactsOf(r);
  return { perf, finished: r.finished, extraSets };
};

/** "Earlier" in the engine's order: by date, then the stable id tiebreak. */
function isEarlier(
  row: { dateIso: string; id: string },
  than: { dateIso: string; id: string },
): boolean {
  if (row.dateIso !== than.dateIso) return row.dateIso < than.dateIso;
  return row.id < than.id;
}

/**
 * The lifter's every logged lift (spec §6.1): one row per exercise with at
 * least one logged set, in any workout (planned, Wing-It or added), archived
 * exercises included and marked. Most recent first, then by name. The Pro
 * call tags come from the gated `getExerciseListCalls`; a Free account's
 * answer has no `calls` field at all.
 */
export async function listLoggedExercises(
  account: Account,
  opts: {
    entitlement?: RequestEntitlement;
    /**
     * Overload 2.0 A6 (spec §6.3, RD-A6-45): `false` when the web page could
     * not check the plan. No call is read and none is withheld: the answer
     * has no `calls` and `locked: null`, so the list shows no tag and no
     * note. Only the web's History → Exercises page and its list pane set
     * it; the mobile API never does (plan-check.test.ts).
     */
    calls?: boolean;
  } = {},
): Promise<LoggedExerciseListDto> {
  const rows = await account.db.loggedExercise.findMany({
    where: { sets: { some: {} } },
    select: {
      ...factSelect,
      exercise: {
        select: { id: true, name: true, deletedAt: true, equipmentType: true },
      },
      gym: { select: { name: true } },
    },
  });

  type Row = (typeof rows)[number];
  const byExercise = new Map<string, Row[]>();
  for (const r of rows) {
    const list = byExercise.get(r.exerciseId);
    if (list) list.push(r);
    else byExercise.set(r.exerciseId, [r]);
  }

  const fact = (r: Row): FactRow & { dateIso: string } => ({
    ...r,
    finished: r.loggedSession.status === "complete",
    dateIso: toIsoDate(r.loggedSession.scheduledFor),
  });
  const newest = <T extends { dateIso: string; id: string }>(list: T[]) =>
    list.reduce((a, b) => (isEarlier(a, b) ? b : a));

  // Pass 1: each lift's scope (a machine's last gym) and latest facts.
  const lifts = [...byExercise.values()].map((list) => {
    const facts = list.map(fact);
    const exercise: ExerciseFields = list[0].exercise;
    const gymVariable = isGymVariable(exercise);
    const externalLoad = requiresExternalWeight(exercise);
    const last = newest(facts);
    const lastRow = list.find((r) => r.id === last.id) as Row;
    return { exercise, facts, gymVariable, externalLoad, last, lastRow };
  });

  // The stored working weight at each machine's last gym (read, never
  // recomputed): one scoped read for those (gym, exercise) pairs only.
  const pairs = lifts
    .filter((l) => l.gymVariable && l.last.gymId !== null)
    .map((l) => ({ gymId: l.last.gymId as string, exerciseId: l.exercise.id }));
  const baselineOf = await readWorkingWeights(account, pairs);

  // The occurrence whose call the Pro tag shows (RD-A4-4): each lift's most
  // recent finished performance with a full prescription (planned sets and
  // target reps, `planSnapshot`), the only kind the engine judges. A lift
  // last trained in Wing-It, or as an exercise added to a planned workout
  // (open-ended, no prescription), shows the call of its latest planned
  // occurrence; a lift with none has no target and no tag.
  const callTargets: { exerciseId: string; loggedExerciseId: string }[] = [];

  const exercises: LoggedExerciseListItemDto[] = lifts.map((l) => {
    const { exercise, facts, gymVariable, externalLoad, last, lastRow } = l;
    const inScope = (r: { gymId: string | null }, gymId: string | null) =>
      !gymVariable || r.gymId === gymId;

    const scoped = facts.filter((r) => inScope(r, last.gymId));
    const best = bestRecordSet(
      recordPopulation(scoped.map(toHistoryRow)),
      externalLoad,
    );

    // New best: the latest finished performance against every earlier
    // finished one, in its own scope (RD-A4-8; the Spotlight's rule).
    const finished = facts.filter((r) => r.finished);
    let newBest = false;
    if (finished.length > 0) {
      const latest = newest(finished);
      const sameScope = finished.filter((r) => inScope(r, latest.gymId));
      newBest = newBestOf(
        {
          last: sameScope
            .filter((r) => r.loggedSessionId === latest.loggedSessionId)
            .map(toHistoryRow),
          prior: sameScope
            .filter(
              (r) =>
                r.loggedSessionId !== latest.loggedSessionId &&
                isEarlier(r, latest),
            )
            .map(toHistoryRow),
        },
        { externalLoad },
      ).newBest;
    }

    // Only a lift that could have a call is a target, judged from Free data
    // (its finished planned performances): the engine makes no call on fewer
    // than MIN_QUALIFYING_SESSIONS qualifying performances, and the judged
    // run is a subset of these, so a skipped lift would read as no call
    // anyway. That spares its gated occurrence read on Pro, and on Free it
    // keeps the Pro note from standing in for missing data.
    const planned = finished.filter((r) => planSnapshot(r) !== null);
    if (planned.length >= MIN_QUALIFYING_SESSIONS) {
      callTargets.push({
        exerciseId: exercise.id,
        loggedExerciseId: newest(planned).id,
      });
    }

    const baseline =
      gymVariable && last.gymId !== null
        ? (baselineOf.get(`${last.gymId}|${exercise.id}`) ?? null)
        : null;
    const machine = gymVariable
      ? {
          gymId: last.gymId,
          gymName: last.gymId === null ? null : (lastRow.gym?.name ?? null),
          workingWeightLbs: baseline,
          // A baseline is canonical pounds only (no typed kilograms).
          ...nullableWeightField(account, "workingWeight", baseline),
        }
      : null;

    return {
      exerciseId: exercise.id,
      name: exercise.name,
      isArchived: exercise.deletedAt !== null,
      kind: gymVariable ? "machine" : externalLoad ? "loaded" : "bodyweight",
      lastIso: last.dateIso,
      bestSet: best
        ? {
            weightLbs: best.weightLbs,
            ...nullableWeightField(
              account,
              "weight",
              best.weightLbs,
              best.weightKg ?? null,
            ),
            reps: best.reps,
            dateIso: best.dateIso,
          }
        : null,
      machine,
      newBest,
      historyHref: exerciseHistoryHref(
        exercise.id,
        gymVariable ? { gymId: last.gymId } : null,
      ),
    };
  });

  exercises.sort((a, b) =>
    a.lastIso !== b.lastIso
      ? a.lastIso < b.lastIso
        ? 1
        : -1
      : a.name.localeCompare(b.name, undefined, { sensitivity: "base" }),
  );

  if (opts.calls === false) return { exercises, locked: null };
  const gated = await getExerciseListCalls(account, callTargets, {
    entitlement: opts.entitlement,
  });
  return { exercises, ...gated };
}

/**
 * One exercise's new best set in one workout, with the best it beat. The
 * facts carry each set's typed kilograms (Weight Units, A4c) for the owner's
 * own DTO; `toNewBestSetDto` turns a fact into the wire shape.
 */
export type NewBestSetFact = Omit<NewBestSetDto, "weight" | "previousBest"> & {
  weightKg?: number | null;
  previousBest: Omit<NewBestSetDto["previousBest"], "weight"> & {
    weightKg?: number | null;
  };
};

/**
 * A new-best fact as the owner's own read sends it: the legacy fields, plus
 * `weight` beside each `weightLbs` on a unit-aware read (A4c §11.3). The
 * typed kilograms never travel on their own.
 */
export function toNewBestSetDto(
  account: Account,
  fact: NewBestSetFact,
): NewBestSetDto {
  const byUnit = weightViewOf(account).byUnit;
  return {
    loggedSetId: fact.loggedSetId,
    weightLbs: fact.weightLbs,
    ...(byUnit
      ? { weight: weightDtoOrNull(fact.weightLbs, fact.weightKg ?? null) }
      : {}),
    reps: fact.reps,
    previousBest: {
      weightLbs: fact.previousBest.weightLbs,
      ...(byUnit
        ? {
            weight: weightDtoOrNull(
              fact.previousBest.weightLbs,
              fact.previousBest.weightKg ?? null,
            ),
          }
        : {}),
      reps: fact.previousBest.reps,
      dateIso: fact.previousBest.dateIso,
    },
  };
}

/**
 * Overload 2.0 C (spec §8.2; RD-C-53): the reads `newBestSetsWith` makes,
 * and nothing else. A structural, read-only type: the acting account's
 * scoped client, a scoped transaction and the showcase's owner read scope
 * (`OwnerReadDb`) all satisfy it, and none of its callers can write through
 * it.
 */
export type NewBestReadDb = {
  readonly loggedExercise: Pick<AccountClient["loggedExercise"], "findMany">;
};

/**
 * The new best sets of the given workouts (spec §6.4): for each FINISHED
 * workout, every exercise whose best working set there beats every earlier
 * finished performance's best set, in the same scope (the gym for a machine
 * or cable), on the records' rule (`newBestOf`). A first performance is never
 * a new best, and a scheduled-deload week's workout holds no record set, so
 * it never sets one. One scoped read of the workouts' performances and one of
 * the earlier finished performances of the exercises involved (bounded by
 * the latest workout's date). Free: the lifter's own logged sets.
 *
 * Returns loggedSessionId → (loggedExerciseId → the new best set).
 */
export async function newBestSetsFor(
  account: Account,
  loggedSessionIds: readonly string[],
  tx?: AccountTx,
): Promise<Map<string, Map<string, NewBestSetFact>>> {
  return newBestSetsWith(tx ?? account.db, loggedSessionIds);
}

/**
 * The read-only core of `newBestSetsFor` (Overload 2.0 C, spec §8.2), on any
 * `NewBestReadDb`. It only reads, and calls only pure judgements
 * (`strengthFactsOf`, `newBestOf`, `recordPopulation`, `bestRecordSet`); it
 * resolves no entitlement and reads no call (guard: social-privacy-guards).
 *
 * `finishedBefore` (the showcase only, RD-C-51): when given, a workout counts,
 * both as a target and as an earlier performance it is compared against, only
 * when it was finished before that instant (`completedAt`, or `performedOn`
 * when `completedAt` is null), so a workout finished later can neither add nor
 * remove a best. `performedBefore` (RD-C-67) bounds the `performedOn`
 * fallback separately and defaults to `finishedBefore`. Without them (every
 * shipped caller) the comparison population is every finished workout,
 * exactly as before.
 */
export async function newBestSetsWith(
  db: NewBestReadDb,
  loggedSessionIds: readonly string[],
  opts: {
    finishedBefore?: Date;
    performedBefore?: Date;
  } = {},
): Promise<Map<string, Map<string, NewBestSetFact>>> {
  const out = new Map<string, Map<string, NewBestSetFact>>();
  if (loggedSessionIds.length === 0) return out;
  const cutoff = opts.finishedBefore;
  const finishedBefore = cutoff
    ? {
        OR: [
          { completedAt: { lt: cutoff } },
          {
            completedAt: null,
            performedOn: { lt: opts.performedBefore ?? cutoff },
          },
        ],
      }
    : {};

  const targets = await db.loggedExercise.findMany({
    where: {
      loggedSessionId: { in: [...loggedSessionIds] },
      loggedSession: { status: "complete", ...finishedBefore },
      sets: { some: {} },
    },
    select: { ...factSelect, exercise: { select: { equipmentType: true } } },
  });
  if (targets.length === 0) return out;

  const latestDate = targets
    .map((t) => t.loggedSession.scheduledFor)
    .reduce((a, b) => (a > b ? a : b));
  const history = await db.loggedExercise.findMany({
    where: {
      exerciseId: { in: [...new Set(targets.map((t) => t.exerciseId))] },
      loggedSession: {
        status: "complete",
        scheduledFor: { lte: latestDate },
        ...finishedBefore,
      },
      sets: { some: {} },
    },
    select: factSelect,
  });

  const fact = (r: (typeof history)[number]) => ({
    ...r,
    finished: true,
    dateIso: toIsoDate(r.loggedSession.scheduledFor),
  });
  const all = history.map(fact);

  // One judgement per (workout, exercise): its performances there, against
  // every earlier finished performance in the same scope.
  const groups = new Map<string, (typeof targets)[number][]>();
  for (const t of targets) {
    const key = `${t.loggedSessionId}|${t.exerciseId}`;
    const list = groups.get(key);
    if (list) list.push(t);
    else groups.set(key, [t]);
  }

  for (const group of groups.values()) {
    const first = group[0];
    const gymVariable = isGymVariable(first.exercise);
    const externalLoad = requiresExternalWeight(first.exercise);
    const here = group.map((t) => fact(t));
    const anchor = here.reduce((a, b) => (isEarlier(b, a) ? b : a));
    const inScope = (r: { gymId: string | null }) =>
      !gymVariable || r.gymId === first.gymId;
    const prior = all.filter(
      (r) =>
        r.exerciseId === first.exerciseId &&
        r.loggedSessionId !== first.loggedSessionId &&
        inScope(r) &&
        isEarlier(r, anchor),
    );
    const result = newBestOf(
      {
        last: here.filter(inScope).map(toHistoryRow),
        prior: prior.map(toHistoryRow),
      },
      { externalLoad },
    );
    if (!result.newBest || !result.lastBest || !result.previousBest) continue;
    const best = result.lastBest;
    const le = group.find((t) => t.id === best.loggedExerciseId);
    const set = le?.sets.find((s) => s.setNumber === best.setNumber);
    if (!le || !set) continue;
    let bySession = out.get(first.loggedSessionId);
    if (!bySession) {
      bySession = new Map();
      out.set(first.loggedSessionId, bySession);
    }
    bySession.set(le.id, {
      loggedSetId: set.id,
      weightLbs: best.weightLbs,
      weightKg: best.weightKg ?? null,
      reps: best.reps,
      previousBest: {
        weightLbs: result.previousBest.weightLbs,
        weightKg: result.previousBest.weightKg ?? null,
        reps: result.previousBest.reps,
        dateIso: result.previousBest.dateIso,
      },
    });
  }
  return out;
}
