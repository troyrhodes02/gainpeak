import { randomUUID } from "node:crypto";
import type { Account } from "@/lib/data/account";
import {
  activateMesocycle,
  archiveDraftMesocycle,
  createMesocycle,
} from "@/lib/plan/mesocycles";
import { addSession, addSessionExercise } from "@/lib/plan/sessions";
import { addPlannedCardio } from "@/lib/plan/cardio";
import { createGym } from "@/lib/gyms/gyms";
import { createCustomExercise } from "@/lib/exercises/exercises";
import { createGoal } from "@/lib/goals/goals";
import { logCardio } from "@/lib/cardio/cardio-logs";
import { startOrResumeWorkout } from "@/lib/logging/sessions";
import {
  completeWorkoutAndReconcile,
  logSetAndReconcile,
} from "@/lib/logging/workflows";
import {
  acceptFriendRequest,
  block,
  sendFriendRequest,
} from "@/lib/social/friends";
import { setVisibility } from "@/lib/profile/showcase";
import { addDays, isoWeekday, todayIso } from "@overload/shared/plan/calendar";
import {
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { createTestAccount } from "../support/accounts";
import { pinDateTo, pinRunDay, resumeRunDay } from "../support/clock";
import { getTestPrisma } from "../support/db";
import { library, type Lib } from "./fixtures";

/**
 * Overload 2.0 C (spec §14.1, §14.2, §15): the showcase world. Owner A
 * trains through the application's write modules only, with every workout
 * FINISHED at a chosen instant (the clock is pinned while it is logged and
 * completed, then released), so "finished before today" is tested on real
 * rows. A's block has a session on every weekday, so any past date can be
 * logged. The clock is pinned to noon UTC of the run's day for the whole test
 * (review N6), so a run across UTC midnight can't fail; release it with
 * `releaseRunDay` (the suites do so in afterEach).
 */

/** A lift name a friend must never receive: A's custom exercise (RD-C-7). */
export const CUSTOM_NAME = "Canary Press";
export const BLOCK_NAME = "Canary Block";
export const GYM_NAME = "Canary Gym";
export const SESSION_NAME = "Canary Session";

export type Loads = Partial<
  Record<"bench" | "chest" | "incline" | "press", { w: number; r: number }>
>;

export type OwnerPlan = Awaited<ReturnType<typeof ownerPlan>>;

/** Noon UTC on `iso`, or an explicit instant. */
export const noon = (iso: string) => new Date(`${iso}T12:00:00.000Z`);

/**
 * A's active block: started `startDaysAgo` days before `today`, `weeks` long,
 * one session on every weekday holding the bench (library barbell), the
 * chest press (library machine, gym-variable), the incline (library) and the
 * custom "Canary Press". Plus a draft and an archived block, a goal and the
 * planned cardio, none of which may reach a friend.
 */
export async function ownerPlan(
  a: Account,
  lib: Lib,
  opts: {
    today: string;
    startDaysAgo?: number;
    weeks?: number;
    deloadEveryWeeks?: number;
  },
) {
  const gym = await createGym(a, { name: GYM_NAME });
  const press = await createCustomExercise(a, {
    name: CUSTOM_NAME,
    primaryMuscle: "chest",
    equipmentType: "other",
  });
  const weeks = opts.weeks ?? 8;
  const meso = await createMesocycle(a, {
    name: BLOCK_NAME,
    startDate: addDays(opts.today, -(opts.startDaysAgo ?? 35)),
    lengthWeeks: String(weeks),
    deloadEveryWeeks: String(opts.deloadEveryWeeks ?? weeks),
    splitType: "custom",
  });
  const sessions: Record<number, string> = {};
  for (let day = 1; day <= 7; day++) {
    const s = await addSession(a, {
      mesocycleId: meso.id,
      name: `${SESSION_NAME} ${day}`,
      dayOfWeek: day,
    });
    sessions[day] = s.id;
    for (const exerciseId of [
      lib.bench.id,
      lib.chestPress.id,
      lib.incline.id,
      press.id,
    ]) {
      await addSessionExercise(a, {
        sessionId: s.id,
        exerciseId,
        plannedSets: "2",
        targetRepMin: "5",
        targetRepMax: "8",
      });
    }
  }
  await addPlannedCardio(a, {
    mesocycleId: meso.id,
    dayOfWeek: isoWeekday(opts.today),
    type: "Canary Rowing",
    durationMin: "41",
  });
  await activateMesocycle(a, { mesocycleId: meso.id, expectedActiveId: null });

  // A draft and an archived block, both named: neither is ever shown.
  await createMesocycle(a, {
    name: "Canary Draft",
    startDate: addDays(opts.today, 7),
    lengthWeeks: "4",
    deloadEveryWeeks: "4",
    splitType: "custom",
  });
  const old = await createMesocycle(a, {
    name: "Canary Archive",
    startDate: "",
    lengthWeeks: "4",
    deloadEveryWeeks: "4",
    splitType: "custom",
  });
  await archiveDraftMesocycle(a, { mesocycleId: old.id });

  return { gym, press, meso, sessions, lib };
}

/**
 * One workout of A's block on `scheduledFor`, logged with `loads` (an
 * exercise without a load is left unlogged) and finished at `finishedAt`
 * (null: finished now, on the real clock). Returns its id.
 */
export async function finishWorkout(
  a: Account,
  plan: OwnerPlan,
  scheduledFor: string,
  loads: Loads,
  finishedAt: Date | null,
): Promise<string> {
  if (finishedAt) pinDateTo(finishedAt);
  try {
    const { loggedSessionId } = await startOrResumeWorkout(a, {
      sessionId: plan.sessions[isoWeekday(scheduledFor)],
      scheduledFor,
      gymId: plan.gym.id,
    });
    const les = await getTestPrisma().loggedExercise.findMany({
      where: { loggedSessionId },
      orderBy: { position: "asc" },
    });
    const byExercise: Record<string, { w: number; r: number } | undefined> = {
      [plan.lib.bench.id]: loads.bench,
      [plan.lib.chestPress.id]: loads.chest,
      [plan.lib.incline.id]: loads.incline,
      [plan.press.id]: loads.press,
    };
    for (const le of les) {
      const load = byExercise[le.exerciseId];
      if (!load) continue;
      for (let n = 1; n <= (le.plannedSets ?? 2); n++) {
        await logSetAndReconcile(a, {
          loggedExerciseId: le.id,
          setNumber: n,
          weightLbs: load.w,
          reps: load.r,
        });
      }
    }
    await completeWorkoutAndReconcile(a, { loggedSessionId });
    return loggedSessionId;
  } finally {
    // Back to the run day (N6) when one is pinned, else the real clock.
    if (finishedAt) resumeRunDay();
  }
}

/** Sets one of the owner's categories through the app's own write. */
export async function show(
  a: Account,
  shown: readonly ShowcaseCategory[],
): Promise<void> {
  for (const c of SHOWCASE_CATEGORIES) {
    await setVisibility(a, c, shown.includes(c) ? "friends" : "only_me");
  }
}

/**
 * The matrix world (spec §14.1), with A in UTC and today the real UTC date:
 *
 *  - T−34: the first performance of every lift (never a new best);
 *  - T−20: a new best on the bench and the custom press;
 *  - T−10: new bests on the bench and the chest press (machine, at A's gym);
 *  - today: a workout finished today (a new best on the bench) and a missed
 *    day (T−3) logged late and finished today (a new best on the chest press
 *    and the incline): neither is shown until tomorrow (RD-C-51).
 *
 * A friend sees, with everything on: the bench and the chest press (T−10,
 * by name), 3 workouts, and week 6 of 8.
 */
export const EXPECTED_ALL = {
  recentBests: [
    { exerciseName: "Barbell Bench Press" },
    { exerciseName: "Chest Press Machine" },
  ],
  workoutCount: 3,
  currentBlock: { week: 6, weeks: 8 },
};

export async function ownerTraining(a: Account, lib: Lib) {
  // N6: the whole world, and the reads after it, sit on one UTC day.
  const today = pinRunDay();
  const plan = await ownerPlan(a, lib, { today });
  const at = (d: number) => addDays(today, d);
  const first = { w: 100, r: 5 };
  await finishWorkout(
    a,
    plan,
    at(-34),
    { bench: first, chest: first, incline: first, press: first },
    noon(at(-34)),
  );
  await finishWorkout(
    a,
    plan,
    at(-20),
    { bench: { w: 110, r: 5 }, chest: first, press: { w: 120, r: 5 } },
    noon(at(-20)),
  );
  await finishWorkout(
    a,
    plan,
    at(-10),
    { bench: { w: 120, r: 5 }, chest: { w: 110, r: 5 } },
    noon(at(-10)),
  );
  // Finished today, on the real clock: shown from tomorrow.
  await finishWorkout(a, plan, today, { bench: { w: 200, r: 5 } }, null);
  await finishWorkout(
    a,
    plan,
    at(-3),
    { chest: { w: 200, r: 5 }, incline: { w: 200, r: 5 } },
    null,
  );
  await createGoal(a, {
    exerciseId: lib.bench.id,
    gymId: null,
    targetWeightLbs: "9437.5",
    targetReps: "29",
  });
  await logCardio(a, {
    mesocycleId: plan.meso.id,
    scheduledFor: today,
    type: "Canary Rowing",
    durationMin: 41,
  });
  return plan;
}

export const VIEWERS = [
  "b",
  "c",
  "d",
  "e",
  "f",
  "g",
  "h",
  "s",
  "x",
  "z",
] as const;
export type Viewer = (typeof VIEWERS)[number];

/**
 * A, the viewers and the third account (spec §14.1): B friend; C asked A; A
 * asked D; E stranger; A blocked F; G blocked A; A and H blocked each other;
 * S A's friend, suspended; X a friend of B only; Z A's friend with training
 * of its own. N: an owner B befriended before N's username was cleared.
 */
export async function showcaseWorld() {
  // N6: pinned before anything is dated; ownerTraining re-pins the same day.
  pinRunDay();
  const lib = await library();
  const tag = randomUUID()
    .replace(/-/g, "")
    .slice(0, 8)
    .replace(/[0-9]/g, (d) => "ghijklmnop"[Number(d)]);
  const ids = ["a", ...VIEWERS, "n"] as const;
  const accounts = {} as Record<(typeof ids)[number], Account>;
  const names = {} as Record<(typeof ids)[number], string>;
  for (const k of ids) {
    accounts[k] = await createTestAccount();
    names[k] = `${k}${k}_${tag}`;
    await getTestPrisma().profile.update({
      where: { userId: accounts[k].userId },
      data: {
        username: names[k],
        displayName: `Person ${k.toUpperCase()} ${tag}`,
        discoverable: true,
        incomingShares: "friends",
      },
    });
  }
  const { a, b, c, g, h, s, x, z, n } = accounts;
  const plan = await ownerTraining(a, lib);

  // Z trains too: a different block, its own new best, its own count.
  const zToday = todayIso("UTC");
  const zPlan = await ownerPlan(z, lib, { today: zToday, startDaysAgo: 14 });
  await finishWorkout(
    z,
    zPlan,
    addDays(zToday, -12),
    { incline: { w: 50, r: 5 } },
    noon(addDays(zToday, -12)),
  );
  await finishWorkout(
    z,
    zPlan,
    addDays(zToday, -5),
    { incline: { w: 60, r: 5 } },
    noon(addDays(zToday, -5)),
  );
  await show(z, SHOWCASE_CATEGORIES);

  const befriend = async (
    p: Account,
    q: Account,
    qName: string,
    pName: string,
  ) => {
    await sendFriendRequest(p, qName);
    await acceptFriendRequest(q, pName);
  };
  await befriend(a, b, names.b, names.a);
  await befriend(a, s, names.s, names.a);
  await befriend(a, z, names.z, names.a);
  await befriend(b, x, names.x, names.b);
  await befriend(n, b, names.b, names.n);
  await befriend(n, a, names.a, names.n);
  await sendFriendRequest(c, names.a);
  await sendFriendRequest(a, names.d);
  await block(a, names.f);
  await block(g, names.a);
  await block(a, names.h);
  // H's own block of A: once A has blocked H, A no longer resolves for H
  // (RD-C-22), so the second direction is written directly, as a lifter who
  // blocked first would hold it.
  await getTestPrisma().userBlock.create({
    data: { userId: h.userId, blockedUserId: a.userId },
  });

  // N trains and shows everything, then loses its username (N6).
  const nPlan = await ownerPlan(n, lib, {
    today: zToday,
    startDaysAgo: 7,
  });
  await finishWorkout(
    n,
    nPlan,
    addDays(zToday, -2),
    { bench: { w: 80, r: 5 } },
    noon(addDays(zToday, -2)),
  );
  await show(n, SHOWCASE_CATEGORIES);
  await getTestPrisma().profile.update({
    where: { userId: n.userId },
    data: { username: null },
  });
  await getTestPrisma().profile.update({
    where: { userId: s.userId },
    data: { status: "suspended" },
  });

  return { lib, accounts, names, plan, tag };
}

export type ShowcaseWorld = Awaited<ReturnType<typeof showcaseWorld>>;

/** Sets A's discoverability, as the run asks. */
export async function setDiscoverable(a: Account, on: boolean): Promise<void> {
  await getTestPrisma().profile.update({
    where: { userId: a.userId },
    data: { discoverable: on },
  });
}
