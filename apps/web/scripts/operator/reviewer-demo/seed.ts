/**
 * Reviewer demo history: inspect and execute (Launch readiness GAIN-380,
 * owner decision R-7). Create-only, on ONE account, through the app's own
 * write functions (startOrResumeWorkout, logSet, completeWorkout, createGym,
 * createGoal), in one transaction:
 *  - LoggedSet rows come only from logSet; nothing is updated or deleted;
 *  - the existing plan is read, never changed;
 *  - idempotent: an account that already holds exactly this history is
 *    "seeded" (nothing to do); any other training history is a conflict and
 *    nothing is written.
 */
import type { Account } from "@/lib/data/account";
import { createGoal } from "@/lib/goals/goals";
import { createGym } from "@/lib/gyms/gyms";
import { logSet } from "@/lib/logging/logged-sets";
import { completeWorkout, startOrResumeWorkout } from "@/lib/logging/sessions";
import {
  planReviewerHistory,
  setKeys,
  type PlanBlock,
  type PlannedWorkout,
} from "./plan";

export const REVIEWER_GYM_NAME = "Home Garage";

export type ReviewerPlan = {
  state: "empty" | "seeded";
  block: PlanBlock;
  workouts: PlannedWorkout[];
  gym: "existing" | "create";
  goal: {
    exerciseId: string;
    name: string;
    weightLbs: number;
    reps: number;
  } | null;
};

export type ReviewerInspection =
  ReviewerPlan | { state: "conflict"; reason: string };

function iso(d: Date | null): string | null {
  return d ? d.toISOString().slice(0, 10) : null;
}

async function readBlock(account: Account): Promise<PlanBlock | string> {
  const blocks = await account.db.mesocycle.findMany({
    where: { status: "active" },
    select: {
      id: true,
      startDate: true,
      lengthWeeks: true,
      sessions: {
        orderBy: { position: "asc" },
        select: {
          id: true,
          name: true,
          dayOfWeek: true,
          sessionExercises: {
            orderBy: { position: "asc" },
            select: {
              exerciseId: true,
              plannedSets: true,
              targetRepMin: true,
              targetRepMax: true,
              exercise: { select: { name: true, equipmentType: true } },
            },
          },
        },
      },
    },
  });
  if (blocks.length !== 1 || !blocks[0].startDate) {
    return "The account doesn't have exactly one active, started block.";
  }
  const b = blocks[0];
  return {
    mesocycleId: b.id,
    startDate: iso(b.startDate)!,
    lengthWeeks: b.lengthWeeks,
    sessions: b.sessions.map((s) => ({
      sessionId: s.id,
      name: s.name,
      dayOfWeek: s.dayOfWeek,
      exercises: s.sessionExercises.map((e) => ({
        exerciseId: e.exerciseId,
        name: e.exercise.name,
        equipmentType: e.exercise.equipmentType,
        plannedSets: e.plannedSets,
        repMin: e.targetRepMin,
        repMax: e.targetRepMax,
      })),
    })),
  };
}

async function storedSetKeys(account: Account): Promise<string[]> {
  const sets = await account.db.loggedSet.findMany({
    select: {
      setNumber: true,
      weightLbs: true,
      reps: true,
      rir: true,
      loggedExercise: {
        select: {
          exerciseId: true,
          loggedSession: { select: { scheduledFor: true, sessionId: true } },
        },
      },
    },
  });
  return sets
    .map(
      (s) =>
        `${iso(s.loggedExercise.loggedSession.scheduledFor)}|${s.loggedExercise.loggedSession.sessionId}|${s.loggedExercise.exerciseId}|${s.setNumber}|${s.weightLbs === null ? "bw" : Number(s.weightLbs)}|${s.reps}|${s.rir}`,
    )
    .sort();
}

/** The goal: the first weighted lift of the first workout, a step ahead. */
function goalFor(workouts: PlannedWorkout[]) {
  const last = [...workouts].reverse();
  for (const w of last) {
    for (const e of w.exercises) {
      const top = e.sets[0];
      if (top && top.weightLbs !== null) {
        return {
          exerciseId: e.exerciseId,
          name: e.name,
          weightLbs: top.weightLbs + 20,
          reps: top.reps,
        };
      }
    }
  }
  return null;
}

export async function inspectReviewerTarget(
  account: Account,
  todayIso: string,
): Promise<ReviewerInspection> {
  const block = await readBlock(account);
  if (typeof block === "string") return { state: "conflict", reason: block };
  const workouts = planReviewerHistory(block, todayIso);
  if (workouts.length === 0) {
    return {
      state: "conflict",
      reason: "The block has no past workouts to log.",
    };
  }
  const [logged, moves, resolutions, cardio, goals, gyms] = await Promise.all([
    account.db.loggedSession.count(),
    account.db.scheduleMove.count(),
    account.db.missedDayResolution.count(),
    account.db.cardioLog.count(),
    account.db.goal.findMany({ select: { exerciseId: true } }),
    account.db.gym.count({ where: { deletedAt: null } }),
  ]);
  if (moves > 0 || resolutions > 0 || cardio > 0) {
    return {
      state: "conflict",
      reason:
        "The account has schedule changes, missed-day choices or cardio. Nothing will be written.",
    };
  }
  const goal = goalFor(workouts);
  const base = {
    block,
    workouts,
    gym: gyms > 0 ? ("existing" as const) : ("create" as const),
    goal,
  };
  if (logged === 0) {
    if (goals.length > 0) {
      return {
        state: "conflict",
        reason:
          "The account has goals but no workouts. Nothing will be written.",
      };
    }
    return { state: "empty", ...base };
  }
  const expected = setKeys(workouts);
  const actual = await storedSetKeys(account);
  const same =
    expected.length === actual.length &&
    expected.every((k, i) => k === actual[i]) &&
    logged === workouts.length;
  return same
    ? { state: "seeded", ...base }
    : {
        state: "conflict",
        reason:
          "The account already has training history that isn't this demo history. Nothing will be written.",
      };
}

export type ReviewerSeedResult = {
  workouts: number;
  sets: number;
  goal: boolean;
  gymCreated: boolean;
};

export async function executeReviewerSeed(
  account: Account,
  inspection: ReviewerPlan,
): Promise<ReviewerSeedResult> {
  if (inspection.state !== "empty") {
    throw new Error("Only an account in the empty state is seeded.");
  }
  let sets = 0;
  let gymCreated = false;
  await account.db.$transaction(
    async (tx) => {
      const existing = await tx.gym.findFirst({
        where: { deletedAt: null },
        orderBy: { createdAt: "asc" },
        select: { id: true },
      });
      const gymId =
        existing?.id ??
        (await createGym(account, { name: REVIEWER_GYM_NAME, address: "" }, tx))
          .id;
      gymCreated = !existing;
      for (const w of inspection.workouts) {
        const { loggedSessionId } = await startOrResumeWorkout(
          account,
          { sessionId: w.sessionId, scheduledFor: w.scheduledFor, gymId },
          tx,
        );
        const les = await tx.loggedExercise.findMany({
          where: { loggedSessionId },
          select: { id: true, plannedExerciseId: true },
          orderBy: { position: "asc" },
        });
        for (const e of w.exercises) {
          const le = les.find((x) => x.plannedExerciseId === e.exerciseId);
          if (!le)
            throw new Error("A planned exercise is missing from a workout.");
          for (const s of e.sets) {
            await logSet(
              account,
              {
                loggedExerciseId: le.id,
                setNumber: s.setNumber,
                ...(s.weightLbs === null ? {} : { weightLbs: s.weightLbs }),
                reps: s.reps,
                rir: s.rir,
              },
              tx,
            );
            sets += 1;
          }
        }
        await completeWorkout(account, { loggedSessionId }, tx);
      }
      if (inspection.goal) {
        await createGoal(
          account,
          {
            exerciseId: inspection.goal.exerciseId,
            targetWeightLbs: inspection.goal.weightLbs,
            targetReps: inspection.goal.reps,
          },
          new Date(),
          tx,
        );
      }
    },
    { timeout: 180_000, maxWait: 20_000 },
  );
  return {
    workouts: inspection.workouts.length,
    sets,
    goal: inspection.goal !== null,
    gymCreated,
  };
}

/** The dry run's plan: dates, workouts, set counts. No personal data. */
export function formatReviewerInspection(i: ReviewerInspection): string {
  if (i.state === "conflict") return `  CONFLICT: ${i.reason}`;
  const lines = [
    `  state:    ${i.state}`,
    `  block:    starts ${i.block.startDate}, ${i.block.lengthWeeks} weeks, ${i.block.sessions.length} sessions (read only)`,
    `  gym:      ${i.gym === "existing" ? "use the account's first gym" : `create "${REVIEWER_GYM_NAME}"`}`,
    `  workouts: ${i.workouts.length} (completed), sets: ${i.workouts.reduce((n, w) => n + w.exercises.reduce((m, e) => m + e.sets.length, 0), 0)}`,
  ];
  for (const w of i.workouts) {
    lines.push(
      `    ${w.scheduledFor}  ${w.sessionName}: ${w.exercises
        .map(
          (e) =>
            `${e.name} ${e.sets.map((s) => `${s.weightLbs ?? "BW"}×${s.reps}`).join(", ")}`,
        )
        .join("; ")}`,
    );
  }
  lines.push(
    i.goal
      ? `  goal:     ${i.goal.name} ${i.goal.weightLbs} lb × ${i.goal.reps}`
      : "  goal:     none (no weighted lift)",
  );
  return lines.join("\n");
}
