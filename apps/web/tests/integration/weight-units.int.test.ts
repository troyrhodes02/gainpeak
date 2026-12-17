/**
 * Weight Units (A4c spec §11.1, §14; integrity review R1–R6), slice S2 on a
 * real database through the real modules: unit-aware writes and the
 * preference.
 *
 *  - A kilogram entry is stored exactly as typed (weight_kg) beside its
 *    canonical pounds (weight_lbs), in the same insert, and 9y's CHECK makes
 *    any other pair unstorable. The shared kgToLbs equals Postgres's
 *    round(kg / 0.45359237, 2) for every kg value (R1).
 *  - An old-shaped request (weightLbs only) stores a pound entry, weight_kg
 *    NULL, exactly as before.
 *  - A weight left as shown, in either unit, is never rewritten: an edit, an
 *    old app's edit, an Edit workout save and a replay all leave both columns
 *    as they were. A different weight changes the entered unit (R3, R4).
 *  - Baselines read canonical pounds only, in the set's transaction (R6).
 *  - A kilogram goal target stores both columns; reaching it is decided on
 *    canonical pounds.
 *  - The preference writes profiles.weight_unit only, for the acting account
 *    only, and is never used to read a number.
 *  - A Free account logs in kilograms, and its export carries the new columns
 *    with formatVersion 1.
 */
import { createHash } from "node:crypto";
import { Prisma } from "@prisma/client";
import { getTestPrisma } from "./support/db";
import {
  createActiveTestMesocycle,
  createTestExercise,
  createTestSession,
  createTestSessionExercise,
} from "./support/plan-factories";
import { createTestAccount, defaultAccount } from "./support/accounts";
import type { Account } from "@/lib/data/account";
import { accountFor } from "@/lib/data/operator";
import {
  addSetToFinishedWorkout,
  editLoggedSet,
  logSet,
} from "@/lib/logging/logged-sets";
import { completeWorkout, startOrResumeWorkout } from "@/lib/logging/sessions";
import { saveWorkoutEdits } from "@/lib/logging/workout-edits";
import { createGoal, reconcileGoalCompletions } from "@/lib/goals/goals";
import { updateWeightUnit } from "@/lib/accounts/weight-unit";
import { buildAccountExport } from "@/lib/accounts/export";
import { getMeView } from "@/lib/views/me";
import { kgToLbs } from "@overload/shared/units/convert";
import { WEIGHT_KG_MAX } from "@overload/shared/logging/weight";

const db = () => getTestPrisma();

let account: Account;
beforeEach(async () => {
  account = await defaultAccount();
});

/** A one-exercise plan owned by `owner` (the default account unless named). */
async function makePlan(
  opts: {
    equipment?: "machine" | "barbell" | "bodyweight";
    plannedSets?: number;
    userId?: string;
  } = {},
) {
  const userId = opts.userId;
  const meso = await createActiveTestMesocycle(userId ? { userId } : {});
  const exercise = await createTestExercise({
    name: "Chest Press Machine",
    equipmentType: opts.equipment ?? "machine",
    primaryMuscle: opts.equipment === "bodyweight" ? "core" : "chest",
    ...(userId ? { userId } : {}),
  });
  const session = await createTestSession(meso.id, {
    dayOfWeek: 1,
    ...(userId ? { userId } : {}),
  });
  await createTestSessionExercise(session.id, exercise.id, {
    plannedSets: opts.plannedSets ?? 3,
    ...(userId ? { userId } : {}),
  });
  return { sessionId: session.id, exerciseId: exercise.id };
}

async function makeGym(owner: Account, name = "Downtown Gym") {
  return db().gym.create({ data: { userId: owner.userId, name } });
}

async function start(
  owner: Account,
  sessionId: string,
  gymId: string,
  scheduledFor = "2026-11-02",
) {
  const { loggedSessionId } = await startOrResumeWorkout(owner, {
    sessionId,
    scheduledFor,
    gymId,
  });
  const le = await db().loggedExercise.findFirstOrThrow({
    where: { loggedSessionId },
    orderBy: { position: "asc" },
  });
  return { loggedSessionId, loggedExerciseId: le.id };
}

const kg = (value: number) => ({ value, unit: "kg" as const });
const lb = (value: number) => ({ value, unit: "lb" as const });

const pair = (s: {
  weightLbs: Prisma.Decimal | null;
  weightKg: Prisma.Decimal | null;
}) => [
  s.weightLbs === null ? null : Number(s.weightLbs),
  s.weightKg === null ? null : Number(s.weightKg),
];

const setRow = (id: string) =>
  db().loggedSet.findUniqueOrThrow({ where: { id } });

/** A hash of every row of the given tables, to prove nothing was written. */
async function rowHash(tables: string[]): Promise<string> {
  const h = createHash("sha256");
  for (const t of tables) {
    const rows = await db().$queryRawUnsafe<{ row: unknown }[]>(
      `SELECT to_jsonb(x) AS row FROM "${t}" x ORDER BY to_jsonb(x)::text`,
    );
    h.update(JSON.stringify(rows));
  }
  return h.digest("hex");
}

describe("R1: the shared kgToLbs is Postgres's round(kg / 0.45359237, 2)", () => {
  it("for every kg hundredth from 0.01 to 4,535.92", async () => {
    const top = Math.round(WEIGHT_KG_MAX * 100);
    const [{ s }] = await db().$queryRawUnsafe<{ s: string }[]>(
      `SELECT string_agg(
                round(((h::numeric / 100)::numeric(6,2)) / 0.45359237, 2)::text,
                ',' ORDER BY h) AS s
         FROM generate_series(1, $1::int) AS h`,
      top,
    );
    const pg = s.split(",");
    expect(pg).toHaveLength(top);
    let mismatches = 0;
    for (let h = 1; h <= top; h++) {
      if (kgToLbs(h / 100).toFixed(2) !== pg[h - 1]) mismatches++;
    }
    expect(mismatches).toBe(0);
  });
});

describe("9y's CHECKs make a mismatched pair unstorable", () => {
  async function aSet() {
    const { sessionId } = await makePlan({ equipment: "barbell" });
    const gym = await makeGym(account);
    const { loggedExerciseId } = await start(account, sessionId, gym.id);
    return logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
  }

  it("refuses kg whose pounds disagree, kg without pounds, and kg beyond 4,535.92", async () => {
    const set = await aSet();
    expect(pair(await setRow(set.id))).toEqual([220.46, 100]);
    const update = (lbs: string | null, kgValue: string | null) =>
      db().$executeRawUnsafe(
        `UPDATE "logged_sets" SET weight_lbs = $1::numeric, weight_kg = $2::numeric WHERE id = $3::uuid`,
        lbs,
        kgValue,
        set.id,
      );
    await expect(update("220.47", "100")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await expect(update("220.46", null)).resolves.toBe(1); // a pound entry
    await expect(update(null, "100")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await expect(update("10000.01", "4535.93")).rejects.toThrow();
    await expect(update("1.00", "0")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await expect(update("9999.99", "4535.92")).resolves.toBe(1);
    await expect(update("220.46", "100")).resolves.toBe(1);
  });

  it("pins a goal's target pounds to its typed kilograms", async () => {
    const ex = await createTestExercise({ name: "Front Squat" });
    const goal = await createGoal(account, {
      exerciseId: ex.id,
      gymId: null,
      targetWeight: kg(100),
      targetReps: 5,
    });
    const set = (lbs: string, kgValue: string | null) =>
      db().$executeRawUnsafe(
        `UPDATE "goals" SET target_weight_lbs = $1::numeric, target_weight_kg = $2::numeric WHERE id = $3::uuid`,
        lbs,
        kgValue,
        goal.id,
      );
    await expect(set("220.45", "100")).rejects.toThrow(
      /goals_target_weight_kg_check/,
    );
    await expect(set("225", null)).resolves.toBe(1);
    await expect(set("220.46", "100")).resolves.toBe(1);
  });
});

describe("logging a set in either unit", () => {
  async function started(equipment: "machine" | "barbell" = "barbell") {
    const { sessionId, exerciseId } = await makePlan({ equipment });
    const gym = await makeGym(account);
    const ids = await start(account, sessionId, gym.id);
    return { ...ids, exerciseId, gymId: gym.id, sessionId };
  }

  it("stores a kg entry exactly with its canonical pounds, and a legacy entry as pounds only", async () => {
    const { loggedExerciseId } = await started();
    const a = await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
    const b = await logSet(account, {
      loggedExerciseId,
      setNumber: 2,
      weightLbs: 225,
      reps: 5,
    });
    const c = await logSet(account, {
      loggedExerciseId,
      setNumber: 3,
      weight: lb(185.5),
      reps: 5,
    });
    expect(pair(await setRow(a.id))).toEqual([220.46, 100]);
    expect(pair(await setRow(b.id))).toEqual([225, null]);
    expect(pair(await setRow(c.id))).toEqual([185.5, null]);
  });

  it("weight wins over weightLbs; the preference never interprets a number", async () => {
    await updateWeightUnit(account, "kg");
    const acting = await accountFor(account.userId);
    expect(acting.weightUnit).toBe("kg");
    const { loggedExerciseId } = await started();
    // A legacy request from a kg lifter is still pounds.
    const legacy = await logSet(acting, {
      loggedExerciseId,
      setNumber: 1,
      weightLbs: 100,
      reps: 5,
    });
    expect(pair(await setRow(legacy.id))).toEqual([100, null]);
    const both = await logSet(acting, {
      loggedExerciseId,
      setNumber: 2,
      weightLbs: 999,
      weight: kg(50),
      reps: 5,
    });
    expect(pair(await setRow(both.id))).toEqual([110.23, 50]);
  });

  it("validates kilograms in their own unit and stores nothing on refusal", async () => {
    const { loggedExerciseId } = await started();
    for (const [weight, message] of [
      [kg(4535.93), "Enter a weight of 4,535.92 kg or less."],
      [kg(0), "Enter a weight above 0."],
      [kg(100.125), "Use at most two decimal places."],
      [{ value: 100, unit: "st" }, "Choose pounds or kilograms."],
    ] as const) {
      await expect(
        logSet(account, {
          loggedExerciseId,
          setNumber: 1,
          weight: weight as never,
          reps: 5,
        }),
      ).rejects.toMatchObject({
        code: "validation_error",
        details: { weight: message },
      });
    }
    await expect(
      logSet(account, {
        loggedExerciseId,
        setNumber: 1,
        weight: null,
        reps: 5,
      }),
    ).rejects.toMatchObject({ details: { weight: "Enter a weight above 0." } });
    expect(await db().loggedSet.count({ where: { loggedExerciseId } })).toBe(0);
  });

  it("a bodyweight exercise refuses any typed weight and stores reps only", async () => {
    const { sessionId } = await makePlan({ equipment: "bodyweight" });
    const gym = await makeGym(account);
    const { loggedExerciseId } = await start(account, sessionId, gym.id);
    await expect(
      logSet(account, {
        loggedExerciseId,
        setNumber: 1,
        weight: kg(10),
        reps: 10,
      }),
    ).rejects.toMatchObject({
      details: { weight: "This is a bodyweight exercise — log reps only." },
    });
    const set = await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: null,
      reps: 10,
    });
    expect(pair(await setRow(set.id))).toEqual([null, null]);
  });

  it("a replay in either unit is the same set; a different weight is a conflict", async () => {
    const { loggedExerciseId } = await started();
    const first = await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
    const replays = [
      { weight: kg(100) },
      // An installed app that read 220.46 lb back and re-sent it.
      { weightLbs: 220.46 },
      { weight: lb(220.46) },
    ];
    for (const w of replays) {
      const again = await logSet(account, {
        loggedExerciseId,
        setNumber: 1,
        ...w,
        reps: 5,
      });
      expect(again.id).toBe(first.id);
    }
    for (const w of [{ weight: kg(100.01) }, { weightLbs: 220.5 }]) {
      await expect(
        logSet(account, { loggedExerciseId, setNumber: 1, ...w, reps: 5 }),
      ).rejects.toMatchObject({ code: "conflict" });
    }
    expect(pair(await setRow(first.id))).toEqual([220.46, 100]);
  });
});

describe("correcting a set: an untouched weight is never rewritten (R3, R4)", () => {
  async function loggedPair() {
    const { sessionId } = await makePlan({ equipment: "barbell" });
    const gym = await makeGym(account);
    const { loggedExerciseId, loggedSessionId } = await start(
      account,
      sessionId,
      gym.id,
    );
    const kgSet = await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
    const lbSet = await logSet(account, {
      loggedExerciseId,
      setNumber: 2,
      weightLbs: 225,
      reps: 5,
    });
    return { kgSet, lbSet, loggedExerciseId, loggedSessionId };
  }

  it("kg view, lb view and an old app leave an untouched weight and its unit as stored", async () => {
    const { kgSet, lbSet } = await loggedPair();
    // A kg set edited in lb view (220.46 shown), and by an old app.
    await editLoggedSet(account, {
      loggedSetId: kgSet.id,
      weight: lb(220.46),
      reps: 6,
    });
    await editLoggedSet(account, {
      loggedSetId: kgSet.id,
      weightLbs: 220.46,
      reps: 7,
    });
    // An lb set edited in kg view (102.06 shown).
    await editLoggedSet(account, {
      loggedSetId: lbSet.id,
      weight: kg(102.06),
      reps: 6,
    });
    const k = await setRow(kgSet.id);
    const l = await setRow(lbSet.id);
    expect([...pair(k), k.reps]).toEqual([220.46, 100, 7]);
    expect([...pair(l), l.reps]).toEqual([225, null, 6]);
  });

  it("a different weight changes the entered unit", async () => {
    const { kgSet, lbSet } = await loggedPair();
    // An old app types 225 on a kg set: it becomes a pound entry.
    await editLoggedSet(account, {
      loggedSetId: kgSet.id,
      weightLbs: 225,
      reps: 5,
    });
    // A kg lifter types 105 on a pound set: it becomes a kg entry.
    await editLoggedSet(account, {
      loggedSetId: lbSet.id,
      weight: kg(105),
      reps: 5,
    });
    expect(pair(await setRow(kgSet.id))).toEqual([225, null]);
    expect(pair(await setRow(lbSet.id))).toEqual([231.49, 105]);
  });

  it("Edit workout: untouched kg-view and lb-view weights change nothing; changed and added sets keep their unit", async () => {
    const { kgSet, lbSet, loggedExerciseId, loggedSessionId } =
      await loggedPair();
    await logSet(account, {
      loggedExerciseId,
      setNumber: 3,
      weightLbs: 225,
      reps: 5,
    });
    await completeWorkout(account, { loggedSessionId });
    const before = await db().loggedSet.findMany({
      where: { loggedExerciseId },
      orderBy: { setNumber: "asc" },
    });
    const untouched = await saveWorkoutEdits(account, {
      loggedSessionId,
      edits: [
        {
          kind: "edit_set",
          loggedSetId: kgSet.id,
          weight: lb(220.46),
          reps: 5,
        },
        {
          kind: "edit_set",
          loggedSetId: lbSet.id,
          weight: kg(102.06),
          reps: 5,
        },
      ],
    });
    expect(untouched.changed).toBe(false);
    expect(
      await db().loggedSet.findMany({
        where: { loggedExerciseId },
        orderBy: { setNumber: "asc" },
      }),
    ).toEqual(before);

    const changed = await saveWorkoutEdits(account, {
      loggedSessionId,
      edits: [
        // Reps only, weight untouched in kg view: the pound set stays pounds.
        {
          kind: "edit_set",
          loggedSetId: lbSet.id,
          weight: kg(102.06),
          reps: 4,
        },
        { kind: "edit_set", loggedSetId: kgSet.id, weight: kg(102.5), reps: 5 },
        {
          kind: "add_set",
          loggedExerciseId,
          setNumber: 4,
          weight: kg(100),
          reps: 5,
        },
      ],
    });
    expect(changed.changed).toBe(true);
    const after = await db().loggedSet.findMany({
      where: { loggedExerciseId },
      orderBy: { setNumber: "asc" },
    });
    expect(after.map((s) => [s.setNumber, ...pair(s), s.reps])).toEqual([
      [1, 225.97, 102.5, 5],
      [2, 225, null, 4],
      [3, 225, null, 5],
      [4, 220.46, 100, 5],
    ]);
    // A replay of the same draft changes nothing (RD-18), in either unit.
    const replay = await saveWorkoutEdits(account, {
      loggedSessionId,
      edits: [
        { kind: "edit_set", loggedSetId: kgSet.id, weightLbs: 225.97, reps: 5 },
        {
          kind: "add_set",
          loggedExerciseId,
          setNumber: 4,
          weightLbs: 220.46,
          reps: 5,
        },
      ],
    });
    expect(replay.changed).toBe(false);
  });

  it("Edit workout refuses a weight with more than two decimals, never treating it as unchanged", async () => {
    const { lbSet, kgSet, loggedSessionId } = await loggedPair();
    await completeWorkout(account, { loggedSessionId });
    for (const edit of [
      { loggedSetId: lbSet.id, weightLbs: 225.001 },
      { loggedSetId: kgSet.id, weight: kg(99.999) },
    ]) {
      await expect(
        saveWorkoutEdits(account, {
          loggedSessionId,
          edits: [{ kind: "edit_set", ...edit, reps: 5 }],
        }),
      ).rejects.toMatchObject({ code: "validation_error" });
    }
    expect(pair(await setRow(lbSet.id))).toEqual([225, null]);
    expect(pair(await setRow(kgSet.id))).toEqual([220.46, 100]);
  });

  it("adding to a finished workout in kg stores both columns", async () => {
    const { loggedExerciseId, loggedSessionId } = await loggedPair();
    await completeWorkout(account, { loggedSessionId });
    const set = await account.db.$transaction((tx) =>
      addSetToFinishedWorkout(
        account,
        { loggedExerciseId, setNumber: 3, weight: kg(97.5), reps: 5 },
        tx,
      ),
    );
    expect(pair(await setRow(set.id))).toEqual([214.95, 97.5]);
  });
});

describe("baselines read canonical pounds, in the set's transaction (R6)", () => {
  const baseline = (gymId: string, exerciseId: string) =>
    db().gymExerciseBaseline.findUnique({
      where: { gymId_exerciseId: { gymId, exerciseId } },
    });

  it("mixed-unit working sets give the canonical median", async () => {
    const { sessionId, exerciseId } = await makePlan({ equipment: "machine" });
    const gym = await makeGym(account);
    const { loggedExerciseId } = await start(account, sessionId, gym.id);
    // 50 kg = 110.23 lb; median of [110.23, 110, 110.23] is 110.23.
    await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(50),
      reps: 8,
    });
    await logSet(account, {
      loggedExerciseId,
      setNumber: 2,
      weightLbs: 110,
      reps: 8,
    });
    expect(await baseline(gym.id, exerciseId)).toBeNull();
    await logSet(account, {
      loggedExerciseId,
      setNumber: 3,
      weight: kg(50),
      reps: 8,
    });
    expect(Number((await baseline(gym.id, exerciseId))!.weightLbs)).toBe(
      110.23,
    );
  });

  it("a kg set whose transaction fails leaves the baseline and history untouched", async () => {
    const { sessionId, exerciseId } = await makePlan({ equipment: "machine" });
    const gym = await makeGym(account);
    const first = await start(account, sessionId, gym.id, "2026-11-02");
    for (const n of [1, 2, 3]) {
      await logSet(account, {
        loggedExerciseId: first.loggedExerciseId,
        setNumber: n,
        weightLbs: 100,
        reps: 8,
      });
    }
    await completeWorkout(account, { loggedSessionId: first.loggedSessionId });
    expect(Number((await baseline(gym.id, exerciseId))!.weightLbs)).toBe(100);

    const second = await start(account, sessionId, gym.id, "2026-11-09");
    for (const n of [1, 2]) {
      await logSet(account, {
        loggedExerciseId: second.loggedExerciseId,
        setNumber: n,
        weight: kg(60), // 132.28 lb: a correction once all three are in
        reps: 8,
      });
    }
    // The completing set and its baseline correction share one transaction:
    // a failure after both ran rolls both back.
    await expect(
      account.db.$transaction(async (tx) => {
        await logSet(
          account,
          {
            loggedExerciseId: second.loggedExerciseId,
            setNumber: 3,
            weight: kg(60),
            reps: 8,
          },
          tx,
        );
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect(Number((await baseline(gym.id, exerciseId))!.weightLbs)).toBe(100);
    expect(
      await db().loggedSet.count({
        where: { loggedExerciseId: second.loggedExerciseId },
      }),
    ).toBe(2);
    // A refused kg value writes nothing either.
    await expect(
      logSet(account, {
        loggedExerciseId: second.loggedExerciseId,
        setNumber: 3,
        weight: kg(4535.93),
        reps: 8,
      }),
    ).rejects.toMatchObject({ code: "validation_error" });
    expect(Number((await baseline(gym.id, exerciseId))!.weightLbs)).toBe(100);
    // Logged for real, the correction lands on canonical pounds.
    await logSet(account, {
      loggedExerciseId: second.loggedExerciseId,
      setNumber: 3,
      weight: kg(60),
      reps: 8,
    });
    expect(Number((await baseline(gym.id, exerciseId))!.weightLbs)).toBe(
      132.28,
    );
  });
});

describe("goals typed in kilograms", () => {
  async function workout(weights: { weight?: unknown; weightLbs?: number }[]) {
    const { sessionId, exerciseId } = await makePlan({ equipment: "barbell" });
    const gym = await makeGym(account);
    return { sessionId, exerciseId, gymId: gym.id, weights };
  }

  async function perform(
    sessionId: string,
    gymId: string,
    scheduledFor: string,
    w: { weight?: { value: number; unit: "kg" | "lb" }; weightLbs?: number },
  ) {
    const { loggedSessionId, loggedExerciseId } = await start(
      account,
      sessionId,
      gymId,
      scheduledFor,
    );
    for (const n of [1, 2, 3]) {
      await logSet(account, { loggedExerciseId, setNumber: n, ...w, reps: 5 });
    }
    await completeWorkout(account, { loggedSessionId });
  }

  it("stores the typed target and its canonical pounds, and refuses a bad kg target", async () => {
    const ex = await createTestExercise({ name: "Overhead Press" });
    const goal = await createGoal(account, {
      exerciseId: ex.id,
      gymId: null,
      targetWeight: kg(100),
      targetReps: 5,
    });
    const row = await db().goal.findUniqueOrThrow({ where: { id: goal.id } });
    expect([Number(row.targetWeightLbs), Number(row.targetWeightKg)]).toEqual([
      220.46, 100,
    ]);
    const legacy = await createGoal(account, {
      exerciseId: (await createTestExercise({ name: "Row" })).id,
      gymId: null,
      targetWeightLbs: "225",
      targetReps: "5",
    });
    const l = await db().goal.findUniqueOrThrow({ where: { id: legacy.id } });
    expect([Number(l.targetWeightLbs), l.targetWeightKg]).toEqual([225, null]);
    await expect(
      createGoal(account, {
        exerciseId: (await createTestExercise({ name: "Dip" })).id,
        gymId: null,
        targetWeight: kg(4535.93),
        targetReps: 5,
      }),
    ).rejects.toMatchObject({
      code: "validation_error",
      details: { targetWeight: "Enter a weight of 4,535.92 kg or less." },
    });
  });

  it("is reached on canonical pounds: a pound set of 220.46 × 5 meets 100 kg × 5, 220.45 does not", async () => {
    const { sessionId, exerciseId, gymId } = await workout([]);
    const goal = await createGoal(account, {
      exerciseId,
      gymId: null,
      targetWeight: kg(100),
      targetReps: 5,
    });
    await perform(sessionId, gymId, "2026-11-02", { weightLbs: 220.45 });
    expect(
      await reconcileGoalCompletions(account, { goalIds: [goal.id] }),
    ).toEqual([]);
    await perform(sessionId, gymId, "2026-11-09", { weightLbs: 220.46 });
    expect(
      await reconcileGoalCompletions(account, { goalIds: [goal.id] }),
    ).toEqual([goal.id]);
  });

  it("a kg set reaches a pound target the same way", async () => {
    const { sessionId, exerciseId, gymId } = await workout([]);
    const goal = await createGoal(account, {
      exerciseId,
      gymId: null,
      targetWeightLbs: 220.46,
      targetReps: 5,
    });
    await perform(sessionId, gymId, "2026-11-02", { weight: kg(100) });
    expect(
      await reconcileGoalCompletions(account, { goalIds: [goal.id] }),
    ).toEqual([goal.id]);
  });
});

describe("the preference (RD-U11)", () => {
  it("every account reads lb until it chooses", async () => {
    const fresh = await createTestAccount();
    expect(fresh.weightUnit).toBe("lb");
    const view = await getMeView(fresh, "lifter@example.com", {
      tourAutoStartOn: false,
    });
    expect(view.weightUnit).toBe("lb");
  });

  it("writes profiles.weight_unit only, for the acting account only", async () => {
    const other = await createTestAccount();
    const { sessionId } = await makePlan({ equipment: "barbell" });
    const gym = await makeGym(account);
    const { loggedExerciseId } = await start(account, sessionId, gym.id);
    await logSet(account, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
    await createGoal(account, {
      exerciseId: (await createTestExercise({ name: "Deadlift" })).id,
      gymId: null,
      targetWeight: kg(180),
      targetReps: 3,
    });
    const tables = ["logged_sets", "goals", "gym_exercise_baselines"];
    const before = await rowHash(tables);
    const otherBefore = await db().profile.findUniqueOrThrow({
      where: { userId: other.userId },
    });
    expect(await updateWeightUnit(account, "kg")).toBe("kg");
    expect(await updateWeightUnit(account, "lb")).toBe("lb");
    expect(await updateWeightUnit(account, "kg")).toBe("kg");
    expect(await rowHash(tables)).toBe(before);
    expect(
      await db().profile.findUniqueOrThrow({ where: { userId: other.userId } }),
    ).toEqual(otherBefore);
    expect((await accountFor(account.userId)).weightUnit).toBe("kg");
    expect((await accountFor(other.userId)).weightUnit).toBe("lb");
  });

  it("refuses anything but lb or kg and changes nothing", async () => {
    for (const bad of ["st", "KG", "", null, 1, undefined]) {
      await expect(updateWeightUnit(account, bad)).rejects.toMatchObject({
        code: "validation_error",
        message: "Choose pounds or kilograms.",
      });
    }
    expect((await accountFor(account.userId)).weightUnit).toBe("lb");
  });
});

describe("Free accounts and the export", () => {
  it("a Free account logs in kg, and its export carries both columns with formatVersion 1", async () => {
    const free = await createTestAccount("UTC", undefined, {
      entitlement: "none",
    });
    const { sessionId } = await makePlan({
      equipment: "barbell",
      userId: free.userId,
    });
    const gym = await makeGym(free);
    const { loggedExerciseId } = await start(free, sessionId, gym.id);
    const set = await logSet(free, {
      loggedExerciseId,
      setNumber: 1,
      weight: kg(100),
      reps: 5,
    });
    await updateWeightUnit(free, "kg");
    const doc = JSON.parse(
      JSON.stringify(await buildAccountExport(await accountFor(free.userId))),
    );
    expect(doc.formatVersion).toBe(1);
    expect(doc.profile.weightUnit).toBe("kg");
    const exported = doc.loggedSets.find(
      (s: { id: string }) => s.id === set.id,
    );
    expect([exported.weightLbs, exported.weightKg]).toEqual(["220.46", "100"]);
  });
});
