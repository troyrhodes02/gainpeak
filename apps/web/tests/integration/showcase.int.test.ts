/**
 * Overload 2.0 C — the showcase's definitions, one by one (spec §6.3, §15;
 * RD-C-51, RD-C-58, RD-C-65, RD-C-67), read as the owner (`getMyShowcase`, the
 * same `showcaseFacts` a friend's read runs) on rows the app's own write
 * modules made:
 *
 *  - finished before today in the OWNER's zone (both sides of UTC), for the
 *    count and the bests; a missed day logged late and finished today is in
 *    neither and removes no earlier best;
 *  - `completedAt` null falls back to `performedOn`: a past planned day
 *    trained today does not count, one trained yesterday does, east and
 *    west of UTC;
 *  - the bests window: 30 days before today in, 31 out;
 *  - a first performance is never a best; a machine best is judged at its
 *    own gym; a deload-week workout and a Wing-It workout count; cardio does
 *    not; today's workout does not.
 */
import type { Account } from "@/lib/data/account";
import { getMyShowcase } from "@/lib/profile/showcase";
import { createGym } from "@/lib/gyms/gyms";
import { logCardio } from "@/lib/cardio/cardio-logs";
import { startOrResumeWorkout } from "@/lib/logging/sessions";
import {
  addExerciseToWorkout,
  startWingItWorkout,
} from "@/lib/logging/wing-it";
import {
  completeWorkoutAndReconcile,
  logSetAndReconcile,
} from "@/lib/logging/workflows";
import {
  addDays,
  isoWeekday,
  parseIsoDate,
  todayIso,
} from "@overload/shared/plan/calendar";
import { SHOWCASE_CATEGORIES } from "@overload/shared/profile/showcase";
import { createTestAccount } from "./support/accounts";
import {
  pinDateTo,
  pinRunDay,
  releaseRunDay,
  resumeRunDay,
} from "./support/clock";
import { getTestPrisma } from "./support/db";
import { library, type Lib } from "./isolation/fixtures";
import {
  finishWorkout,
  noon,
  ownerPlan,
  show,
  type OwnerPlan,
} from "./isolation/showcase-world";

// Review N6: every test sits on one UTC day (noon of the run's day), so a
// run across UTC midnight can't move "today" under it.
beforeEach(() => {
  pinRunDay();
});
afterEach(() => {
  releaseRunDay();
});

/** Runs `fn` with the clock pinned to `instant`, then returns to the run day. */
async function at<T>(instant: Date, fn: () => Promise<T>): Promise<T> {
  pinDateTo(instant);
  try {
    return await fn();
  } finally {
    resumeRunDay();
  }
}

/**
 * Logs one set of `exerciseId` at `w`×`r` on `scheduledFor` (the session of
 * that weekday) at `gymId`, then finishes the workout, with the clock at
 * `finishedAt` throughout.
 */
async function trainAt(
  a: Account,
  plan: OwnerPlan,
  scheduledFor: string,
  loads: Record<string, { w: number; r: number }>,
  finishedAt: Date,
  gymId: string = plan.gym.id,
): Promise<string> {
  return at(finishedAt, async () => {
    const { loggedSessionId } = await startOrResumeWorkout(a, {
      sessionId: plan.sessions[isoWeekday(scheduledFor)],
      scheduledFor,
      gymId,
    });
    const les = await getTestPrisma().loggedExercise.findMany({
      where: { loggedSessionId },
    });
    for (const le of les) {
      const load = loads[le.exerciseId];
      if (!load) continue;
      await logSetAndReconcile(a, {
        loggedExerciseId: le.id,
        setNumber: 1,
        weightLbs: load.w,
        reps: load.r,
      });
    }
    await completeWorkoutAndReconcile(a, { loggedSessionId });
    return loggedSessionId;
  });
}

let lib: Lib;
beforeEach(async () => {
  lib = await library();
});

describe("finished before today, in the owner's zone (RD-C-51)", () => {
  it("west of UTC: a workout finished this evening counts only from the owner's tomorrow", async () => {
    // Los Angeles is UTC−8 in December. At 2026-12-14T23:00Z it is still
    // 12-14 (15:00) there, while UTC is on 12-14 too; at 12-15T05:00Z it is
    // 12-14 21:00 there but already 12-15 in UTC.
    const zone = "America/Los_Angeles";
    const a = await createTestAccount(zone);
    const plan = await at(new Date("2026-12-14T20:00:00Z"), () =>
      ownerPlan(a, lib, { today: "2026-12-14", startDaysAgo: 20 }),
    );
    await show(a, SHOWCASE_CATEGORIES);
    const bench = lib.bench.id;
    await trainAt(
      a,
      plan,
      "2026-12-01",
      { [bench]: { w: 100, r: 5 } },
      new Date("2026-12-01T20:00:00Z"),
    );
    // Finished 12-14 15:00 in LA (before UTC's 12-15 midnight).
    await trainAt(
      a,
      plan,
      "2026-12-14",
      { [bench]: { w: 110, r: 5 } },
      new Date("2026-12-14T23:00:00Z"),
    );

    // 12-15T05:00Z: LA's today is still 12-14, so it is not shown, although
    // a server-zone (UTC) cutoff would have shown it.
    const sameDay = await at(new Date("2026-12-15T05:00:00Z"), () =>
      getMyShowcase(a),
    );
    expect(sameDay.workoutCount).toBe(1);
    expect(sameDay.recentBests).toBeUndefined();
    // 12-15T09:00Z: LA's 12-15 01:00. Shown.
    const next = await at(new Date("2026-12-15T09:00:00Z"), () =>
      getMyShowcase(a),
    );
    expect(next.workoutCount).toBe(2);
    expect(next.recentBests).toEqual([{ exerciseName: "Barbell Bench Press" }]);
  });

  it("east of UTC: a workout finished late yesterday in the owner's zone counts while UTC is still on that day", async () => {
    // Auckland is UTC+13 in December. 2026-12-14T10:30Z is 12-14 23:30
    // there; at 12-14T12:00Z it is already 12-15 01:00 there, while UTC is
    // still on 12-14 (where a server-zone cutoff would hide it).
    const zone = "Pacific/Auckland";
    const a = await createTestAccount(zone);
    const plan = await at(new Date("2026-12-14T01:00:00Z"), () =>
      ownerPlan(a, lib, { today: "2026-12-14", startDaysAgo: 20 }),
    );
    await show(a, SHOWCASE_CATEGORIES);
    const bench = lib.bench.id;
    await trainAt(
      a,
      plan,
      "2026-12-01",
      { [bench]: { w: 100, r: 5 } },
      new Date("2026-11-30T23:00:00Z"),
    );
    await trainAt(
      a,
      plan,
      "2026-12-14",
      { [bench]: { w: 110, r: 5 } },
      new Date("2026-12-14T10:30:00Z"),
    );
    const out = await at(new Date("2026-12-14T12:00:00Z"), () =>
      getMyShowcase(a),
    );
    expect(out.workoutCount).toBe(2);
    expect(out.recentBests).toEqual([{ exerciseName: "Barbell Bench Press" }]);
  });

  it("a missed day logged late and finished today is in neither, and removes no earlier best it beats or ties", async () => {
    const a = await createTestAccount();
    const today = todayIso("UTC");
    const plan = await ownerPlan(a, lib, { today, startDaysAgo: 35 });
    await show(a, SHOWCASE_CATEGORIES);
    const bench = lib.bench.id;
    const chest = lib.chestPress.id;
    await finishWorkout(
      a,
      plan,
      addDays(today, -20),
      { bench: { w: 100, r: 5 }, chest: { w: 100, r: 5 } },
      noon(addDays(today, -20)),
    );
    await finishWorkout(
      a,
      plan,
      addDays(today, -10),
      { bench: { w: 110, r: 5 }, chest: { w: 110, r: 5 } },
      noon(addDays(today, -10)),
    );
    const before = await getMyShowcase(a);
    expect(before.workoutCount).toBe(2);
    expect(before.recentBests).toEqual([
      { exerciseName: "Barbell Bench Press" },
      { exerciseName: "Chest Press Machine" },
    ]);
    // T−12 (before the T−10 bests), logged now and finished today: it would
    // beat the bench and tie the chest press at T−12, which would make
    // T−10's no longer new. Until tomorrow it is in nothing.
    await trainAt(
      a,
      plan,
      addDays(today, -12),
      { [bench]: { w: 200, r: 5 }, [chest]: { w: 110, r: 5 } },
      new Date(),
    );
    expect(await getMyShowcase(a)).toEqual(before);
  });

  it.each([
    // East of UTC: today's UTC midnight is AFTER the zone's start of today.
    ["Pacific/Auckland"],
    // West of UTC: today's UTC midnight is BEFORE the zone's start of today,
    // so a bound of `startOfToday` alone would let a row dated today count
    // (RD-C-67).
    ["America/Los_Angeles"],
  ])(
    "`completedAt` null falls back to `performedOn`, in %s: a past day trained today does not count, one trained yesterday does",
    async (zone) => {
      // 2026-12-14T20:00Z: Auckland's 12-15 09:00, Los Angeles's 12-14 12:00.
      const now = new Date("2026-12-14T20:00:00Z");
      const a = await createTestAccount(zone);
      const today = await at(now, async () => todayIso(zone));
      const plan = await at(now, () =>
        ownerPlan(a, lib, { today, startDaysAgo: 35 }),
      );
      await show(a, ["workout_count"]);
      const bench = lib.bench.id;
      const dayOf = async (d: number) =>
        trainAt(
          a,
          plan,
          addDays(today, d),
          { [bench]: { w: 100, r: 5 } },
          // Noon UTC two days later: in both zones, a day the owner has seen.
          new Date(`${addDays(today, d + 2)}T12:00:00Z`),
        );
      // Both planned days are in the past (scheduledFor < today).
      const trainedToday = await dayOf(-5);
      const trainedYesterday = await dayOf(-6);
      // Legacy rows with no finish time: judged by the day trained, stored
      // as that date's UTC midnight.
      await getTestPrisma().loggedSession.update({
        where: { id: trainedToday },
        data: { completedAt: null, performedOn: parseIsoDate(today) as Date },
      });
      await getTestPrisma().loggedSession.update({
        where: { id: trainedYesterday },
        data: {
          completedAt: null,
          performedOn: parseIsoDate(addDays(today, -1)) as Date,
        },
      });
      expect(await at(now, () => getMyShowcase(a))).toEqual({
        workoutCount: 1,
      });
      // The next day in the owner's zone, both count.
      const tomorrow = new Date(now.getTime() + 24 * 3600 * 1000);
      expect(await at(tomorrow, () => getMyShowcase(a))).toEqual({
        workoutCount: 2,
      });
    },
  );
});

describe("the definitions (§6.3)", () => {
  it("the bests window: 30 days before today is in, 31 is out", async () => {
    const today = todayIso("UTC");
    const run = async (bestDaysAgo: number) => {
      const a = await createTestAccount();
      const plan = await ownerPlan(a, lib, { today, startDaysAgo: 50 });
      await show(a, ["recent_bests"]);
      await finishWorkout(
        a,
        plan,
        addDays(today, -45),
        { bench: { w: 100, r: 5 } },
        noon(addDays(today, -45)),
      );
      await finishWorkout(
        a,
        plan,
        addDays(today, -bestDaysAgo),
        { bench: { w: 110, r: 5 } },
        noon(addDays(today, -bestDaysAgo)),
      );
      return getMyShowcase(a);
    };
    expect(await run(30)).toEqual({
      recentBests: [{ exerciseName: "Barbell Bench Press" }],
    });
    expect(await run(31)).toEqual({});
  });

  it("a first performance is never a best; today's workout is not counted", async () => {
    const a = await createTestAccount();
    const today = todayIso("UTC");
    const plan = await ownerPlan(a, lib, { today, startDaysAgo: 35 });
    await show(a, SHOWCASE_CATEGORIES);
    await finishWorkout(
      a,
      plan,
      addDays(today, -3),
      { bench: { w: 100, r: 5 } },
      noon(addDays(today, -3)),
    );
    await finishWorkout(a, plan, today, { bench: { w: 300, r: 5 } }, null);
    expect(await getMyShowcase(a)).toEqual({
      workoutCount: 1,
      currentBlock: { week: 6, weeks: 8 },
    });
  });

  it("a machine best is judged at its own gym", async () => {
    const a = await createTestAccount();
    const today = todayIso("UTC");
    const plan = await ownerPlan(a, lib, { today, startDaysAgo: 35 });
    const other = await createGym(a, { name: "Second Gym" });
    await show(a, ["recent_bests"]);
    const chest = lib.chestPress.id;
    // 100 at the first gym; 80 then 90 at the second: 90 is a new best
    // there, although lower than the first gym's.
    await trainAt(
      a,
      plan,
      addDays(today, -20),
      { [chest]: { w: 100, r: 5 } },
      noon(addDays(today, -20)),
    );
    await trainAt(
      a,
      plan,
      addDays(today, -15),
      { [chest]: { w: 80, r: 5 } },
      noon(addDays(today, -15)),
      other.id,
    );
    expect(await getMyShowcase(a)).toEqual({});
    await trainAt(
      a,
      plan,
      addDays(today, -5),
      { [chest]: { w: 90, r: 5 } },
      noon(addDays(today, -5)),
      other.id,
    );
    expect(await getMyShowcase(a)).toEqual({
      recentBests: [{ exerciseName: "Chest Press Machine" }],
    });
  });

  it("a deload-week workout and a Wing-It workout count; cardio does not", async () => {
    const a = await createTestAccount();
    const today = todayIso("UTC");
    // Deload every 2nd week: T−5 is day 9, in week 2 (a scheduled deload
    // week) of a block started T−14; today is in week 3.
    const plan = await ownerPlan(a, lib, {
      today,
      startDaysAgo: 14,
      weeks: 4,
      deloadEveryWeeks: 2,
    });
    await show(a, ["workout_count", "current_block"]);
    await finishWorkout(
      a,
      plan,
      addDays(today, -5),
      { bench: { w: 100, r: 5 } },
      noon(addDays(today, -5)),
    );
    expect(await getMyShowcase(a)).toEqual({
      workoutCount: 1,
      currentBlock: { week: 3, weeks: 4 },
    });
    // A Wing-It workout on T−2.
    await at(noon(addDays(today, -2)), async () => {
      const { loggedSessionId } = await startWingItWorkout(a, {
        gymId: plan.gym.id,
      });
      const { loggedExerciseId } = await addExerciseToWorkout(a, {
        loggedSessionId,
        exerciseId: lib.incline.id,
      });
      await logSetAndReconcile(a, {
        loggedExerciseId,
        setNumber: 1,
        weightLbs: 80,
        reps: 5,
      });
      await completeWorkoutAndReconcile(a, { loggedSessionId });
    });
    // Cardio (the planned cardio falls on today's weekday): never a workout.
    await logCardio(a, {
      mesocycleId: plan.meso.id,
      scheduledFor: today,
      type: "Canary Rowing",
      durationMin: 41,
    });
    expect(await getMyShowcase(a)).toEqual({
      workoutCount: 2,
      currentBlock: { week: 3, weeks: 4 },
    });
  });

  it("no active block: no current block; an owner with nothing shows `{}`", async () => {
    const a = await createTestAccount();
    await show(a, SHOWCASE_CATEGORIES);
    expect(await getMyShowcase(a)).toEqual({});
    // A block that starts in the future is not current yet.
    const today = todayIso("UTC");
    await ownerPlan(a, lib, { today, startDaysAgo: -7 });
    expect(await getMyShowcase(a)).toEqual({});
  });
});
