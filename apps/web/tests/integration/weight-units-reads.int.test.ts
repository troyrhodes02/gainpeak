/**
 * Weight Units, slice S3 (A4c spec §11.2–§11.5, §14.8–§14.9; GainPeak
 * RD-E-93, RD-E-97): the read side through the real mobile route handlers on
 * a real database. Only Supabase Auth is replaced (an opaque token
 * "t.<userId>.s" verifies as that user).
 *
 *  - Compatibility: a request WITHOUT `X-Overload-Weight-Units: 1` is the
 *    legacy response. It carries none of the new unit fields and only pound
 *    text, and it is the same whatever the account's preference. For a pound
 *    account the header only ADDS keys: removing them gives the no-header
 *    response exactly.
 *  - With the header: `WeightDto` beside every stored weight (the entered
 *    unit's value exact), `LoadByUnitDto` beside every derived load, and the
 *    server's text in the account's unit.
 *  - Suggestions per unit (§11.4): +2.5 kg in kilograms; a converted working
 *    weight rounds to 0.5; the legacy `lbs` of a pound-typed history is the
 *    shipped arithmetic.
 *  - Gating: a Free account with the header receives no Pro number in either
 *    unit.
 *  - Isolation: another account's ids stay not-found with the header.
 *  - Export: the additive `units` key, format version 1.
 */
jest.mock("next/server", () => ({
  ...jest.requireActual("next/server"),
  connection: async () => {},
}));
jest.mock("@/lib/data/access-token", () => ({
  verifyAccessToken: async (token: string) => {
    const userId = token.split(".")[1];
    return { kind: "user", userId, email: `${userId}@example.test` };
  },
}));

import { randomUUID } from "node:crypto";
import type { Account } from "@/lib/data/account";
import { GET as todayRoute } from "@/app/api/mobile/v1/today/route";
import { GET as workoutRoute } from "@/app/api/mobile/v1/workouts/[loggedSessionId]/route";
import { GET as historyDetailRoute } from "@/app/api/mobile/v1/history/[loggedSessionId]/route";
import { GET as historyWeekRoute } from "@/app/api/mobile/v1/history/route";
import { GET as historyExercisesRoute } from "@/app/api/mobile/v1/history/exercises/route";
import { GET as exerciseHistoryRoute } from "@/app/api/mobile/v1/exercises/[exerciseId]/history/route";
import { GET as goalsRoute } from "@/app/api/mobile/v1/goals/route";
import { GET as goalRoute } from "@/app/api/mobile/v1/goals/[goalId]/route";
import { GET as goalHistoryRoute } from "@/app/api/mobile/v1/goals/history/route";
import { GET as goalCardRoute } from "@/app/api/mobile/v1/cards/goals/[goalId]/route";
import { GET as setCardRoute } from "@/app/api/mobile/v1/cards/sets/[loggedSetId]/route";
import { GET as workoutCardRoute } from "@/app/api/mobile/v1/cards/workouts/[loggedSessionId]/route";
import { GET as profileSummaryRoute } from "@/app/api/mobile/v1/me/profile-summary/route";
import { GET as exportRoute } from "@/app/api/mobile/v1/me/export/route";
import { PATCH as editSetRoute } from "@/app/api/mobile/v1/sets/[loggedSetId]/route";
import { GET as goalFormRoute } from "@/app/api/mobile/v1/exercises/[exerciseId]/goal-form/route";
import { PUT as logSetRoute } from "@/app/api/mobile/v1/logged-exercises/[loggedExerciseId]/sets/[setNumber]/route";
import { createGoal } from "@/lib/goals/goals";
import { createGym } from "@/lib/gyms/gyms";
import { logSet } from "@/lib/logging/logged-sets";
import { completeWorkout, startOrResumeWorkout } from "@/lib/logging/sessions";
import { activateMesocycle, createMesocycle } from "@/lib/plan/mesocycles";
import { addSession, addSessionExercise } from "@/lib/plan/sessions";
import { updateWeightUnit } from "@/lib/accounts/weight-unit";
import { addDays, isoWeekday, todayIso } from "@overload/shared/plan/calendar";
import { KG_PER_LB } from "@overload/shared/units/convert";
import { EXPORT_UNITS_RULE } from "@overload/shared/units/export";
import {
  offerFor,
  offerValue,
  weightToSend,
  type CardSet,
} from "@overload/shared/logging/set-entry";
import { createTestAccount } from "./support/accounts";
import { getTestPrisma } from "./support/db";

type Handler = (
  request: Request,
  route: { params: Promise<never> },
) => Promise<Response>;

const db = () => getTestPrisma();
const today = () => todayIso("UTC");
const UNITS = { "x-overload-weight-units": "1" };

/** Every key S3 adds to a read (A4c spec §11.3). None existed before. */
const NEW_KEYS = new Set([
  "weight",
  "suggestedWeight",
  "byUnit",
  "targetWeight",
  "e1rmByUnit",
  "targetE1rmByUnit",
  "bestE1rmByUnit",
  "valueByUnit",
  "projectedByUnit",
  "latestByUnit",
  "amountByUnit",
  "workingWeight",
  // A raw kilogram column must never leak into a read (export rows aside).
  "weightKg",
  "targetWeightKg",
]);

async function call(
  handler: unknown,
  account: Account,
  opts: {
    method?: string;
    json?: unknown;
    params?: Record<string, string>;
    query?: string;
    headers?: Record<string, string>;
  } = {},
) {
  const headers = new Headers({
    "x-overload-app-version": "9.9.9",
    authorization: `Bearer t.${account.userId}.s`,
    ...opts.headers,
  });
  const body = opts.json === undefined ? undefined : JSON.stringify(opts.json);
  if (body !== undefined) headers.set("content-type", "application/json");
  const res = await (handler as Handler)(
    new Request(
      `http://localhost/api/mobile/v1/x${opts.query ? `?${opts.query}` : ""}`,
      {
        method: opts.method ?? (body === undefined ? "GET" : "POST"),
        headers,
        body,
      },
    ),
    { params: Promise.resolve(opts.params ?? {}) as Promise<never> },
  );
  const text = await res.text();
  return { status: res.status, text, body: text ? JSON.parse(text) : null };
}

/**
 * Whether `key` under `parent` is an S3 field. The one legacy key with a new
 * key's name is the exercise history's weight trend (`trend.weight`).
 */
const isNewKey = (key: string, parent: string | null) =>
  NEW_KEYS.has(key) && !(parent === "trend" && key === "weight");

/** Every S3 key anywhere in a JSON value. */
function newKeysIn(
  value: unknown,
  parent: string | null = null,
  out = new Set<string>(),
): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => newKeysIn(v, parent, out));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (isNewKey(k, parent)) out.add(`${parent ?? ""}.${k}`);
      newKeysIn(v, k, out);
    }
  }
  return out;
}

/** The value with every S3 key removed, at any depth. */
function withoutNewKeys(value: unknown, parent: string | null = null): unknown {
  if (Array.isArray(value)) return value.map((v) => withoutNewKeys(v, parent));
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k]) => !isNewKey(k, parent))
        .map(([k, v]) => [k, withoutNewKeys(v, k)]),
    );
  }
  return value;
}

async function libraryExercise(name: string) {
  return db().exercise.create({
    data: {
      name,
      primaryMuscle: "chest",
      equipmentType: "barbell",
      isCustom: false,
      sourceId: randomUUID(),
    },
  });
}

const kg = (value: number) => ({ value, unit: "kg" as const });

/**
 * A block that started three weeks ago with "Push" on today's weekday: bench
 * 3 × 5 typed in KILOGRAMS (97.5 kg, then 100 kg) and row 3 × 8 typed in
 * POUNDS (130 lb, then 135 lb), two finished workouts at the top of the
 * range with a rising e1RM, so both lifts are called Progress. Today's
 * workout is started with nothing logged. A bench goal of 120 kg × 5 is
 * active; a row goal of 50 kg × 5 was already met, so it is reached.
 */
async function story(account: Account) {
  const bench = await libraryExercise(`Bench ${randomUUID()}`);
  const row = await libraryExercise(`Row ${randomUUID()}`);
  const gym = await createGym(account, { name: "Downtown Gym" });
  const meso = await createMesocycle(account, {
    name: "Spring Strength",
    startDate: addDays(today(), -21),
    lengthWeeks: "8",
    deloadEveryWeeks: "8",
    splitType: "custom",
  });
  const push = await addSession(account, {
    mesocycleId: meso.id,
    name: "Push",
    dayOfWeek: isoWeekday(today()),
  });
  for (const [exerciseId, reps] of [
    [bench.id, "5"],
    [row.id, "8"],
  ] as const) {
    await addSessionExercise(account, {
      sessionId: push.id,
      exerciseId,
      plannedSets: "3",
      targetRepMin: reps,
      targetRepMax: reps,
    });
  }
  await activateMesocycle(account, {
    mesocycleId: meso.id,
    expectedActiveId: null,
  });
  const sessions: { loggedSessionId: string; benchSetId: string }[] = [];
  for (const [daysAgo, benchKg, rowLbs] of [
    [14, 97.5, 130],
    [7, 100, 135],
  ] as const) {
    const { loggedSessionId } = await startOrResumeWorkout(account, {
      sessionId: push.id,
      scheduledFor: addDays(today(), -daysAgo),
      gymId: gym.id,
    });
    const les = await db().loggedExercise.findMany({
      where: { loggedSessionId },
    });
    let benchSetId = "";
    for (const le of les) {
      const isBench = le.exerciseId === bench.id;
      for (let n = 1; n <= 3; n++) {
        const set = await logSet(account, {
          loggedExerciseId: le.id,
          setNumber: n,
          ...(isBench ? { weight: kg(benchKg) } : { weightLbs: rowLbs }),
          reps: isBench ? 5 : 8,
        });
        if (isBench && n === 1) benchSetId = set.id;
      }
    }
    await completeWorkout(account, { loggedSessionId });
    sessions.push({ loggedSessionId, benchSetId });
  }
  const benchGoal = await createGoal(account, {
    exerciseId: bench.id,
    gymId: null,
    targetWeight: kg(120),
    targetReps: 5,
  });
  const rowGoal = await createGoal(account, {
    exerciseId: row.id,
    gymId: null,
    targetWeight: kg(50),
    targetReps: 5,
  });
  const todayWorkout = await startOrResumeWorkout(account, {
    sessionId: push.id,
    scheduledFor: today(),
    gymId: gym.id,
  });
  const todayLes = await db().loggedExercise.findMany({
    where: { loggedSessionId: todayWorkout.loggedSessionId },
  });
  const leOf = (exerciseId: string) =>
    todayLes.find((le) => le.exerciseId === exerciseId)!.id;
  return {
    bench,
    row,
    sessions,
    benchGoal,
    rowGoal,
    todayId: todayWorkout.loggedSessionId,
    todayBenchLe: leOf(bench.id),
    todayRowLe: leOf(row.id),
  };
}

type Story = Awaited<ReturnType<typeof story>>;

/**
 * Every weight-bearing read of the story (A4c §11.3), by name, with the
 * request options a non-GET needs. `PATCH /sets/{id}` re-sends the stored
 * values (an absolute edit that changes nothing), so it can run repeatedly.
 */
function reads(s: Story) {
  const rows: [
    string,
    unknown,
    Record<string, string>,
    { method?: string; json?: unknown }?,
  ][] = [
    ["GET /today", todayRoute, {}],
    ["GET /workouts/{id}", workoutRoute, { loggedSessionId: s.todayId }],
    [
      "GET /history/{id}",
      historyDetailRoute,
      { loggedSessionId: s.sessions[1].loggedSessionId },
    ],
    ["GET /history", historyWeekRoute, {}],
    ["GET /history/exercises", historyExercisesRoute, {}],
    [
      "GET /exercises/{bench}/history",
      exerciseHistoryRoute,
      { exerciseId: s.bench.id },
    ],
    [
      "GET /exercises/{row}/history",
      exerciseHistoryRoute,
      { exerciseId: s.row.id },
    ],
    ["GET /goals", goalsRoute, {}],
    ["GET /goals/{bench}", goalRoute, { goalId: s.benchGoal.id }],
    ["GET /goals/history", goalHistoryRoute, {}],
    ["GET /cards/goals/{row}", goalCardRoute, { goalId: s.rowGoal.id }],
    [
      "GET /cards/sets/{bench}",
      setCardRoute,
      { loggedSetId: s.sessions[1].benchSetId },
    ],
    [
      "GET /cards/workouts/{id}",
      workoutCardRoute,
      { loggedSessionId: s.sessions[1].loggedSessionId },
    ],
    ["GET /me/profile-summary", profileSummaryRoute, {}],
    // The duplicate branch: the bench already has an active goal.
    [
      "GET /exercises/{bench}/goal-form",
      goalFormRoute,
      { exerciseId: s.bench.id },
    ],
    [
      "PATCH /sets/{bench}",
      editSetRoute,
      { loggedSetId: s.sessions[1].benchSetId },
      { method: "PATCH", json: { weight: kg(100), reps: 5 } },
    ],
  ];
  return rows;
}

/**
 * A write's answer with its write time masked: re-sending the same set still
 * stamps `updatedAt` (shipped behaviour), and the instant is not what is
 * compared. Reads are compared exactly.
 */
const stable = (text: string) =>
  text.replace(/"updatedAt":"[^"]+"/g, '"updatedAt":"<write time>"');

describe("compatibility: without the units header, the legacy response (§11.2, RD-U9)", () => {
  it("for a pound account, the header only adds the unit fields", async () => {
    const account = await createTestAccount();
    const s = await story(account);
    for (const [name, handler, params, extra] of reads(s)) {
      const legacy = await call(handler, account, { ...extra, params });
      const aware = await call(handler, account, {
        ...extra,
        params,
        headers: UNITS,
      });
      expect([name, legacy.status]).toEqual([name, 200]);
      expect([name, aware.status]).toEqual([name, 200]);
      const added = [...newKeysIn(legacy.body)];
      expect([name, added]).toEqual([name, []]);
      expect([
        name,
        stable(JSON.stringify(withoutNewKeys(aware.body))),
      ]).toEqual([name, stable(legacy.text)]);
    }
  });

  it("for a kilogram account, it is pound text with no new field, whatever the preference", async () => {
    const account = await createTestAccount();
    const s = await story(account);
    const before = new Map<string, string>();
    for (const [name, handler, params, extra] of reads(s)) {
      before.set(
        name,
        stable((await call(handler, account, { ...extra, params })).text),
      );
    }
    await updateWeightUnit(account, "kg");
    for (const [name, handler, params, extra] of reads(s)) {
      const legacy = await call(handler, account, { ...extra, params });
      expect([name, legacy.status]).toEqual([name, 200]);
      const added = [...newKeysIn(legacy.body)];
      expect([name, added]).toEqual([name, []]);
      expect([name, /\d\s?kg\b|kilogram/.test(legacy.text)]).toEqual([
        name,
        false,
      ]);
      // The preference never reaches a legacy response (byte for byte).
      expect([name, stable(legacy.text)]).toEqual([name, before.get(name)]);
    }
    // An unknown header value is not the signal.
    const odd = await call(workoutRoute, account, {
      params: { loggedSessionId: s.todayId },
      headers: { "x-overload-weight-units": "2" },
    });
    expect([...newKeysIn(odd.body)]).toEqual([]);
  });

  it("legacy suggestions keep the shipped pound arithmetic for pound-typed history", async () => {
    const account = await createTestAccount();
    const s = await story(account);
    await updateWeightUnit(account, "kg");
    const { body } = await call(workoutRoute, account, {
      params: { loggedSessionId: s.todayId },
    });
    const row = body.progression.find(
      (p: { loggedExerciseId: string }) => p.loggedExerciseId === s.todayRowLe,
    ).progression;
    expect(row.suggestion).toEqual({ lbs: 140, kind: "progress_increment" });
    expect(row.recommendation.action).toBe("Try 140 lb today (+5 lb)");
    const bench = body.progression.find(
      (p: { loggedExerciseId: string }) =>
        p.loggedExerciseId === s.todayBenchLe,
    ).progression;
    // A kilogram-typed history in pounds: 220.46 + 5, rounded to 0.5.
    expect(bench.suggestion).toEqual({
      lbs: 225.5,
      kind: "progress_increment",
    });
    expect(bench.recommendation.action).toBe("Try 225.5 lb today (+5 lb)");
  });
});

describe("with the units header: fields and text in the account's unit (§11.3, §11.4)", () => {
  let account: Account;
  let s: Story;
  beforeEach(async () => {
    account = await createTestAccount();
    s = await story(account);
    await updateWeightUnit(account, "kg");
  });

  it("the workout: suggestions per unit, the offered weight and the sets", async () => {
    const { body } = await call(workoutRoute, account, {
      params: { loggedSessionId: s.todayId },
      headers: UNITS,
    });
    const prog = (le: string) =>
      body.progression.find(
        (p: { loggedExerciseId: string }) => p.loggedExerciseId === le,
      ).progression;
    // 100 kg typed → 102.5 kg (+2.5 kg) / 225.5 lb.
    expect(prog(s.todayBenchLe).suggestion).toEqual({
      lbs: 225.5,
      kind: "progress_increment",
      byUnit: { lb: 225.5, kg: 102.5 },
    });
    expect(prog(s.todayBenchLe).recommendation.action).toBe(
      "Try 102.5 kg today (+2.5 kg)",
    );
    // 135 lb typed → 140 lb / 61.23 + 2.5 = 63.73 → 63.5 kg.
    expect(prog(s.todayRowLe).suggestion).toEqual({
      lbs: 140,
      kind: "progress_increment",
      byUnit: { lb: 140, kg: 63.5 },
    });
    expect(prog(s.todayRowLe).recommendation.action).toBe(
      "Try 63.5 kg today (+2.5 kg)",
    );
    const card = (le: string) =>
      body.workout.exercises.find(
        (e: { loggedExerciseId: string }) => e.loggedExerciseId === le,
      );
    expect(card(s.todayBenchLe).suggestedWeightLbs).toBe(220.46);
    expect(card(s.todayBenchLe).suggestedWeight).toEqual({
      lb: 220.46,
      kg: 100,
      unit: "kg",
    });
    expect(card(s.todayRowLe).suggestedWeight).toEqual({
      lb: 135,
      kg: 61.23,
      unit: "lb",
    });
    expect(card(s.todayBenchLe).previousPerformance.sets[0].weight).toEqual({
      lb: 220.46,
      kg: 100,
      unit: "kg",
    });
    // Open rows carry an explicit null weight.
    expect(card(s.todayBenchLe).sets[0]).toMatchObject({
      saved: false,
      weightLbs: null,
      weight: null,
    });
  });

  it("logging a set answers the stored weight in both units", async () => {
    const aware = await call(logSetRoute, account, {
      method: "PUT",
      params: { loggedExerciseId: s.todayBenchLe, setNumber: "1" },
      json: { weight: kg(102.5), reps: 5 },
      headers: UNITS,
    });
    expect(aware.status).toBe(200);
    expect(aware.body).toMatchObject({
      weightLbs: 225.97,
      weight: { lb: 225.97, kg: 102.5, unit: "kg" },
    });
    const legacy = await call(logSetRoute, account, {
      method: "PUT",
      params: { loggedExerciseId: s.todayRowLe, setNumber: "1" },
      json: { weightLbs: 140, reps: 8 },
    });
    expect(legacy.status).toBe(200);
    expect(legacy.body.weightLbs).toBe(140);
    expect("weight" in legacy.body).toBe(false);
  });

  it("RD-E-112: an untouched pre-fill in the other unit is stored as entered, with no false new best", async () => {
    type Card = {
      loggedExerciseId: string;
      requiresExternalWeight: boolean;
      sets: CardSet[];
      suggestedWeightLbs: number | null;
      suggestedWeight?: { lb: number; kg: number; unit: "lb" | "kg" } | null;
      workingWeightFromBaseline?: boolean;
    };
    // Exactly what the web card does with a box nobody touched: read the
    // offer in the viewer's unit (kg), put its number in the box, Log set.
    const logUntouched = async (
      le: string,
      setNumber: number,
      reps: number,
    ) => {
      const { body } = await call(workoutRoute, account, {
        params: { loggedSessionId: s.todayId },
        headers: UNITS,
      });
      const card = (body.workout.exercises as Card[]).find(
        (e) => e.loggedExerciseId === le,
      )!;
      const offer = offerFor(
        {
          requiresExternalWeight: card.requiresExternalWeight,
          sets: card.sets,
          workingWeightLbs: card.suggestedWeightLbs,
          workingWeight: card.suggestedWeight,
          workingWeightFromBaseline: card.workingWeightFromBaseline,
        },
        "kg",
      )!;
      const sent = weightToSend(offer, offerValue(offer), "kg");
      const res = await call(logSetRoute, account, {
        method: "PUT",
        params: { loggedExerciseId: le, setNumber: String(setNumber) },
        json: { weight: sent, reps },
        headers: UNITS,
      });
      expect(res.status).toBe(200);
      return { offer, sent };
    };

    // The row was typed as 135 lb; in kilograms the box shows 61.23.
    const first = await logUntouched(s.todayRowLe, 1, 8);
    expect(first.offer.value).toBe(61.23);
    expect(first.offer.source.kind).toBe("working_weight");
    expect(first.sent).toEqual({ value: 135, unit: "lb" });
    // Set 2 and 3 are pre-filled from the set just logged.
    const second = await logUntouched(s.todayRowLe, 2, 8);
    expect(second.offer.source).toEqual({ kind: "previous_set", setNumber: 1 });
    expect(second.sent).toEqual({ value: 135, unit: "lb" });
    await logUntouched(s.todayRowLe, 3, 8);
    // The bench was typed as 100 kg: it goes back as 100 kg.
    for (const n of [1, 2, 3]) {
      const bench = await logUntouched(s.todayBenchLe, n, 5);
      expect(bench.sent).toEqual({ value: 100, unit: "kg" });
    }

    const stored = await db().loggedSet.findMany({
      where: { loggedExerciseId: { in: [s.todayRowLe, s.todayBenchLe] } },
      select: { loggedExerciseId: true, weightLbs: true, weightKg: true },
    });
    const pairs = (le: string) =>
      stored
        .filter((r) => r.loggedExerciseId === le)
        .map((r) => [
          Number(r.weightLbs),
          r.weightKg === null ? null : Number(r.weightKg),
        ]);
    // Not 135.01 lb (61.23 kg converted back), and no kilograms invented.
    expect(pairs(s.todayRowLe)).toEqual([
      [135, null],
      [135, null],
      [135, null],
    ]);
    expect(pairs(s.todayBenchLe)).toEqual([
      [220.46, 100],
      [220.46, 100],
      [220.46, 100],
    ]);

    // Equal to last week, so neither lift reads as a new best.
    await completeWorkout(account, { loggedSessionId: s.todayId });
    const list = await call(historyExercisesRoute, account, { headers: UNITS });
    const item = (id: string) =>
      list.body.exercises.find(
        (e: { exerciseId: string }) => e.exerciseId === id,
      );
    expect(item(s.row.id).newBest).toBe(false);
    expect(item(s.bench.id).newBest).toBe(false);
  });

  it("exercise history: records, trends, sessions and the call in kilograms", async () => {
    const { body: view } = await call(exerciseHistoryRoute, account, {
      params: { exerciseId: s.bench.id },
      headers: UNITS,
    });
    const body = view.history;
    expect(body.records.bestSet).toMatchObject({
      weightLbs: 220.46,
      weight: { lb: 220.46, kg: 100, unit: "kg" },
    });
    // Epley 220.46 × (1 + 5/30) = 257.2 lb; 100 × 7/6 = 116.7 kg.
    expect(body.records.bestE1rm).toBe(257);
    expect(body.records.bestE1rmByUnit).toEqual({ lb: 257, kg: 117 });
    expect(body.trend.weight.latestByUnit).toEqual({ lb: 220.46, kg: 100 });
    expect(body.trend.e1rm.latestByUnit).toEqual({ lb: 257, kg: 117 });
    expect(body.trend.e1rm.points.at(-1).valueByUnit).toEqual({
      lb: 257,
      kg: 117,
    });
    expect(body.trend.reps.latestByUnit).toBeNull();
    expect(body.trend.weight.points.at(-1).setsLabel).toBe("100 × 5 · 5 · 5");
    expect(body.sessions.rows[0].workingSets[0].weight).toEqual({
      lb: 220.46,
      kg: 100,
      unit: "kg",
    });
    expect(body.next.recommendation.action).toBe(
      "Try 102.5 kg next time (+2.5 kg)",
    );
    // The same calls in either unit: only the words and the fields differ.
    const legacy = await call(exerciseHistoryRoute, account, {
      params: { exerciseId: s.bench.id },
    });
    expect(legacy.body.history.next.tag).toBe(body.next.tag);
    expect(
      legacy.body.history.sessions.rows.map((r: { call: string }) => r.call),
    ).toEqual(body.sessions.rows.map((r: { call: string }) => r.call));
    expect(legacy.body.history.trend.weight.points.at(-1).setsLabel).toBe(
      "220.46 × 5 · 5 · 5",
    );
  });

  it("goals: the target as typed, the best set and both e1RMs", async () => {
    const { body } = await call(goalRoute, account, {
      params: { goalId: s.benchGoal.id },
      headers: UNITS,
    });
    expect(body.targetWeightLbs).toBe(264.55);
    expect(body.targetWeight).toEqual({ lb: 264.55, kg: 120, unit: "kg" });
    expect(body.targetLabel).toBe("120 kg × 5");
    expect(body.best.weight).toEqual({ lb: 220.46, kg: 100, unit: "kg" });
    expect(body.best.e1rmByUnit).toEqual({ lb: 257, kg: 117 });
    expect(body.targetE1rmByUnit).toEqual({ lb: 309, kg: 140 });
    const legacy = await call(goalRoute, account, {
      params: { goalId: s.benchGoal.id },
    });
    expect(legacy.body.targetLabel).toBe("264.55 lb × 5");
    expect(legacy.body.percent).toBe(body.percent);
  });

  it("card sources, the new best set and the profile's reached goal", async () => {
    const goalCard = await call(goalCardRoute, account, {
      params: { goalId: s.rowGoal.id },
      headers: UNITS,
    });
    expect(goalCard.body.targetWeight).toEqual({
      lb: 110.23,
      kg: 50,
      unit: "kg",
    });
    expect(goalCard.body.achieved).toEqual({
      weightLbs: 130,
      weight: { lb: 130, kg: 58.97, unit: "lb" },
      reps: 8,
    });
    const setCard = await call(setCardRoute, account, {
      params: { loggedSetId: s.sessions[1].benchSetId },
      headers: UNITS,
    });
    expect(setCard.body.weight).toEqual({ lb: 220.46, kg: 100, unit: "kg" });
    const detail = await call(historyDetailRoute, account, {
      params: { loggedSessionId: s.sessions[1].loggedSessionId },
      headers: UNITS,
    });
    const bench = detail.body.detail.exercises.find(
      (e: { exerciseId: string }) => e.exerciseId === s.bench.id,
    );
    expect(bench.newBestSet.weight).toEqual({
      lb: 220.46,
      kg: 100,
      unit: "kg",
    });
    expect(bench.newBestSet.previousBest.weight).toEqual({
      lb: 214.95,
      kg: 97.5,
      unit: "kg",
    });
    const summary = await call(profileSummaryRoute, account, {
      headers: UNITS,
    });
    const reached = summary.body.achievements.find(
      (a: { kind: string }) => a.kind === "goal_reached",
    );
    expect(reached.targetWeight).toEqual({ lb: 110.23, kg: 50, unit: "kg" });
    const list = await call(historyExercisesRoute, account, {
      headers: UNITS,
    });
    const listed = list.body.exercises.find(
      (e: { exerciseId: string }) => e.exerciseId === s.bench.id,
    );
    expect(listed.bestSet.weight).toEqual({ lb: 220.46, kg: 100, unit: "kg" });
  });

  it("the export adds the units note and keeps format version 1 (§11.5)", async () => {
    const { status, body } = await call(exportRoute, account, {
      headers: UNITS,
    });
    expect(status).toBe(200);
    expect(body.formatVersion).toBe(1);
    expect(body.units).toEqual({
      preference: "kg",
      kgPerLb: KG_PER_LB,
      rule: EXPORT_UNITS_RULE,
    });
    expect(body.profile.weightUnit).toBe("kg");
    expect(
      body.loggedSets.some((x: { weightKg: unknown }) => x.weightKg === "100"),
    ).toBe(true);
  });
});

describe("gating: a Free account never receives a Pro number in either unit (§11.3)", () => {
  it("withholds the call, the suggestion, the e1RM and the trends with the header", async () => {
    const account = await createTestAccount("UTC", randomUUID(), {
      entitlement: "none",
    });
    const s = await story(account);
    await updateWeightUnit(account, "kg");
    const workout = await call(workoutRoute, account, {
      params: { loggedSessionId: s.todayId },
      headers: UNITS,
    });
    for (const p of workout.body.progression) {
      expect(p.progression).toMatchObject({
        suggestion: null,
        recommendation: null,
        tag: null,
        locked: "progression_insights",
      });
    }
    const history = await call(exerciseHistoryRoute, account, {
      params: { exerciseId: s.bench.id },
      headers: UNITS,
    });
    expect(history.body.history.records).toMatchObject({
      bestE1rm: null,
      bestE1rmByUnit: null,
    });
    expect(history.body.history.trend.e1rm).toBeNull();
    expect(history.body.history.trend.weight).toBeNull();
    expect(history.body.history.next.recommendation).toBeNull();
    // Free data keeps its unit fields: the best set is the lifter's own.
    expect(history.body.history.records.bestSet.weight).toEqual({
      lb: 220.46,
      kg: 100,
      unit: "kg",
    });
    const today = await call(todayRoute, account, { headers: UNITS });
    // Goal progress (its e1RM included) is Free, so the goal blocks are left
    // out; every Pro surface carries no per-unit number at all.
    const pro = [
      JSON.stringify(workout.body),
      JSON.stringify(history.body.history),
      JSON.stringify({ ...today.body, goals: null }),
    ];
    for (const text of pro) {
      expect(text).not.toMatch(/Try \d|Stay at \d|Deload week: \d/);
      expect(text).not.toMatch(
        /"(byUnit|e1rmByUnit|bestE1rmByUnit|projectedByUnit|latestByUnit|amountByUnit|valueByUnit)":\{/,
      );
    }
  });
});

describe("isolation: the header reaches no other account's rows (§13)", () => {
  it("another account's ids stay not-found with the header", async () => {
    const owner = await createTestAccount();
    const s = await story(owner);
    const other = await createTestAccount();
    await updateWeightUnit(other, "kg");
    for (const [name, handler, params, extra] of reads(s)) {
      // Per-account routes only (a library exercise's history is the
      // reader's own, so it is not another account's id).
      if (Object.keys(params).length === 0 || "exerciseId" in params) continue;
      const res = await call(handler, other, {
        ...extra,
        params,
        headers: UNITS,
      });
      expect([name, res.status]).toEqual([name, 404]);
      expect([name, res.text.includes(s.bench.name)]).toEqual([name, false]);
    }
  });
});
