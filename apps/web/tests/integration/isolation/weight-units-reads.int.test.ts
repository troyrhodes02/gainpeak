/**
 * Cross-account isolation — Weight Units reads (A4c spec §11.3, §13; GainPeak
 * RD-E-97). No new owned model and no new route: S3 adds unit fields to
 * existing reads and a display header. This proves, with the header on, that
 * a second account sees none of the first's typed kilograms, canonical
 * pounds, records, goals or suggestions — on a shared library exercise, in
 * its own lists, or by naming the first's ids — and that the header never
 * selects another account's preference or rows.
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
import { GET as historyExercisesRoute } from "@/app/api/mobile/v1/history/exercises/route";
import { GET as exerciseHistoryRoute } from "@/app/api/mobile/v1/exercises/[exerciseId]/history/route";
import { GET as goalsRoute } from "@/app/api/mobile/v1/goals/route";
import { GET as goalRoute } from "@/app/api/mobile/v1/goals/[goalId]/route";
import { GET as goalCardRoute } from "@/app/api/mobile/v1/cards/goals/[goalId]/route";
import { GET as setCardRoute } from "@/app/api/mobile/v1/cards/sets/[loggedSetId]/route";
import { GET as workoutCardRoute } from "@/app/api/mobile/v1/cards/workouts/[loggedSessionId]/route";
import { GET as profileSummaryRoute } from "@/app/api/mobile/v1/me/profile-summary/route";
import { GET as exportRoute } from "@/app/api/mobile/v1/me/export/route";
import { updateWeightUnit } from "@/lib/accounts/weight-unit";
import { createGoal } from "@/lib/goals/goals";
import { createGym } from "@/lib/gyms/gyms";
import { logSet } from "@/lib/logging/logged-sets";
import { completeWorkout, startOrResumeWorkout } from "@/lib/logging/sessions";
import { activateMesocycle, createMesocycle } from "@/lib/plan/mesocycles";
import { addSession, addSessionExercise } from "@/lib/plan/sessions";
import { addDays, isoWeekday, todayIso } from "@overload/shared/plan/calendar";
import { kgToLbs } from "@overload/shared/units/convert";
import { getTestPrisma } from "../support/db";
import { createTestAccount } from "../support/accounts";
import { snapshotAccount } from "./support";

type Handler = (
  request: Request,
  route: { params: Promise<never> },
) => Promise<Response>;

const db = () => getTestPrisma();
const today = () => todayIso("UTC");
const UNITS = { "x-overload-weight-units": "1" };

async function call(
  handler: unknown,
  account: Account,
  params: Record<string, string> = {},
) {
  const res = await (handler as Handler)(
    new Request("http://localhost/api/mobile/v1/x", {
      headers: {
        "x-overload-app-version": "9.9.9",
        authorization: `Bearer t.${account.userId}.s`,
        ...UNITS,
      },
    }),
    { params: Promise.resolve(params) as Promise<never> },
  );
  const text = await res.text();
  return { status: res.status, text, body: text ? JSON.parse(text) : null };
}

/**
 * The owner trains a shared library bench on today's weekday, typed in
 * kilograms (`setKg`), finishes two workouts, starts today's, and sets a
 * kilogram goal (`goalKg`).
 */
async function train(
  owner: Account,
  benchId: string,
  setKg: number,
  goalKg: number,
) {
  const gym = await createGym(owner, { name: `Gym ${randomUUID()}` });
  const meso = await createMesocycle(owner, {
    name: `Block ${randomUUID()}`,
    startDate: addDays(today(), -21),
    lengthWeeks: "8",
    deloadEveryWeeks: "8",
    splitType: "custom",
  });
  const push = await addSession(owner, {
    mesocycleId: meso.id,
    name: "Push",
    dayOfWeek: isoWeekday(today()),
  });
  await addSessionExercise(owner, {
    sessionId: push.id,
    exerciseId: benchId,
    plannedSets: "2",
    targetRepMin: "5",
    targetRepMax: "5",
  });
  await activateMesocycle(owner, {
    mesocycleId: meso.id,
    expectedActiveId: null,
  });
  const ids = { sessions: [] as string[], sets: [] as string[] };
  for (const daysAgo of [14, 7]) {
    const { loggedSessionId } = await startOrResumeWorkout(owner, {
      sessionId: push.id,
      scheduledFor: addDays(today(), -daysAgo),
      gymId: gym.id,
    });
    const le = await db().loggedExercise.findFirstOrThrow({
      where: { loggedSessionId },
    });
    for (const n of [1, 2]) {
      const set = await logSet(owner, {
        loggedExerciseId: le.id,
        setNumber: n,
        weight: { value: setKg, unit: "kg" },
        reps: 5,
      });
      ids.sets.push(set.id);
    }
    await completeWorkout(owner, { loggedSessionId });
    ids.sessions.push(loggedSessionId);
  }
  const goal = await createGoal(owner, {
    exerciseId: benchId,
    gymId: null,
    targetWeight: { value: goalKg, unit: "kg" },
    targetReps: 5,
  });
  const current = await startOrResumeWorkout(owner, {
    sessionId: push.id,
    scheduledFor: today(),
    gymId: gym.id,
  });
  return { ...ids, goalId: goal.id, todayId: current.loggedSessionId };
}

let a: Account;
let b: Account;
let benchId: string;
let aIds: Awaited<ReturnType<typeof train>>;
/** A's numbers in either unit; none may appear in B's answers. */
let aMarkers: string[];

beforeEach(async () => {
  a = await createTestAccount();
  b = await createTestAccount();
  const bench = await db().exercise.create({
    data: {
      name: `Bench ${randomUUID()}`,
      primaryMuscle: "chest",
      equipmentType: "barbell",
      isCustom: false,
      sourceId: randomUUID(),
    },
  });
  benchId = bench.id;
  aIds = await train(a, benchId, 123.45, 150.5);
  await train(b, benchId, 60, 70);
  await updateWeightUnit(a, "kg");
  aMarkers = [
    "123.45",
    String(kgToLbs(123.45)),
    "150.5",
    String(kgToLbs(150.5)),
    // A's next step and its pound twin (123.45 + 2.5 kg).
    "125.95",
  ];
});

describe("Weight Units reads: isolation with the units header", () => {
  it("B's own reads carry B's numbers in B's unit and none of A's", async () => {
    const reads = [
      [todayRoute, {}],
      [historyExercisesRoute, {}],
      [exerciseHistoryRoute, { exerciseId: benchId }],
      [goalsRoute, {}],
      [profileSummaryRoute, {}],
      [exportRoute, {}],
    ] as const;
    for (const [handler, params] of reads) {
      const res = await call(handler, b, params);
      expect(res.status).toBe(200);
      for (const marker of aMarkers) {
        expect([marker, res.text.includes(marker)]).toEqual([marker, false]);
      }
    }
    // B kept pounds: A's kilogram preference never reaches B's text.
    const history = await call(exerciseHistoryRoute, b, {
      exerciseId: benchId,
    });
    expect(history.body.history.records.bestSet.weight).toEqual({
      lb: kgToLbs(60),
      kg: 60,
      unit: "kg",
    });
    expect(history.body.history.next.recommendation.action).toMatch(/ lb /);
    const exp = await call(exportRoute, b);
    expect(exp.body.units.preference).toBe("lb");
  });

  it("A's ids answer B with the missing-id 404, with the header, and nothing changes", async () => {
    const aSnap = await snapshotAccount(a.userId);
    const foreign = [
      [workoutRoute, { loggedSessionId: aIds.todayId }],
      [historyDetailRoute, { loggedSessionId: aIds.sessions[1] }],
      [goalRoute, { goalId: aIds.goalId }],
      [goalCardRoute, { goalId: aIds.goalId }],
      [setCardRoute, { loggedSetId: aIds.sets[0] }],
      [workoutCardRoute, { loggedSessionId: aIds.sessions[1] }],
    ] as const;
    for (const [handler, params] of foreign) {
      const key = Object.keys(params)[0];
      const missing = await call(handler, b, { [key]: randomUUID() });
      const res = await call(handler, b, params);
      expect([params, res.status, res.body]).toEqual([
        params,
        404,
        missing.body,
      ]);
      for (const marker of aMarkers) {
        expect(res.text).not.toContain(marker);
      }
    }
    expect(await snapshotAccount(a.userId)).toEqual(aSnap);
  });
});
