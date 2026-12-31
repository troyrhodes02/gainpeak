/**
 * Reviewer demo history (Launch readiness GAIN-380, owner decision R-7): the
 * synthetic training history for the ONE named App Review account. Pure: it
 * turns the account's own active block into a list of past workouts and their
 * sets. Every number is generated here from the plan's rep ranges, never
 * copied from another account.
 *
 * Rules:
 *  - every past occurrence of the active block's scheduled sessions, from the
 *    block's start to yesterday (so no missed-day prompt), oldest first;
 *  - today's and later workouts are left for the reviewer to start;
 *  - a load starts at a plain value for its equipment and rises one step
 *    every second time the workout is done; reps alternate between the top of
 *    the planned range on every set and a set or two short, so the calls show
 *    progress and hold; RIR is recorded (2, then 1);
 *  - a bodyweight exercise has no weight (stored NULL, never 0).
 */
import { addDays, isoWeekday } from "@overload/shared/plan/calendar";

export type PlanExercise = {
  exerciseId: string;
  name: string;
  equipmentType: string;
  plannedSets: number;
  repMin: number;
  repMax: number;
};

export type PlanSession = {
  sessionId: string;
  name: string;
  dayOfWeek: number | null;
  exercises: PlanExercise[];
};

export type PlanBlock = {
  mesocycleId: string;
  startDate: string;
  lengthWeeks: number;
  sessions: PlanSession[];
};

export type PlannedSet = {
  setNumber: number;
  weightLbs: number | null;
  reps: number;
  rir: number;
};

export type PlannedWorkout = {
  sessionId: string;
  sessionName: string;
  scheduledFor: string;
  exercises: { exerciseId: string; name: string; sets: PlannedSet[] }[];
};

const START_LBS: Record<string, number> = {
  barbell: 95,
  ez_bar: 50,
  dumbbell: 30,
  kettlebell: 35,
  cable: 60,
  machine: 90,
  plate_loaded: 90,
};
const STEP_LBS: Record<string, number> = {
  barbell: 5,
  ez_bar: 5,
  dumbbell: 5,
  kettlebell: 5,
  cable: 5,
  machine: 10,
  plate_loaded: 10,
};

/** The past occurrences of the block's scheduled sessions, oldest first. */
export function pastOccurrences(
  block: PlanBlock,
  todayIso: string,
): { session: PlanSession; date: string }[] {
  const last = addDays(block.startDate, block.lengthWeeks * 7 - 1);
  const out: { session: PlanSession; date: string }[] = [];
  for (let d = block.startDate; d < todayIso && d <= last; d = addDays(d, 1)) {
    for (const s of block.sessions) {
      if (s.dayOfWeek !== null && s.dayOfWeek === isoWeekday(d)) {
        out.push({ session: s, date: d });
      }
    }
  }
  return out;
}

export function planReviewerHistory(
  block: PlanBlock,
  todayIso: string,
): PlannedWorkout[] {
  const seen = new Map<string, number>();
  return pastOccurrences(block, todayIso).map(({ session, date }) => {
    const k = seen.get(session.sessionId) ?? 0;
    seen.set(session.sessionId, k + 1);
    return {
      sessionId: session.sessionId,
      sessionName: session.name,
      scheduledFor: date,
      exercises: session.exercises.map((e) => {
        const bodyweight = e.equipmentType === "bodyweight";
        const start = START_LBS[e.equipmentType] ?? 45;
        const step = STEP_LBS[e.equipmentType] ?? 5;
        const weight = bodyweight ? null : start + step * Math.floor(k / 2);
        const top = k % 2 === 1;
        const sets: PlannedSet[] = [];
        for (let i = 0; i < e.plannedSets; i++) {
          const short = top ? 0 : Math.min(i, 2);
          sets.push({
            setNumber: i + 1,
            weightLbs: weight,
            reps: Math.max(e.repMin, e.repMax - short),
            rir: i === e.plannedSets - 1 ? 1 : 2,
          });
        }
        return { exerciseId: e.exerciseId, name: e.name, sets };
      }),
    };
  });
}

/** One stable line per set, to compare a plan with what is stored. */
export function setKeys(workouts: PlannedWorkout[]): string[] {
  return workouts
    .flatMap((w) =>
      w.exercises.flatMap((e) =>
        e.sets.map(
          (s) =>
            `${w.scheduledFor}|${w.sessionId}|${e.exerciseId}|${s.setNumber}|${s.weightLbs ?? "bw"}|${s.reps}|${s.rir}`,
        ),
      ),
    )
    .sort();
}
