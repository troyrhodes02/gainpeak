import { randomUUID } from "node:crypto";
import type { Account } from "@/lib/data/account";
import { createGym } from "@/lib/gyms/gyms";
import { listWorkoutArchive } from "@/lib/logging/workout-archive";
import { startWingItWorkout } from "@/lib/logging/wing-it";
import { readWorkoutArchive } from "@/lib/api/mobile/workouts";
import { readExerciseHistory } from "@/lib/api/mobile/goals";
import { ApiFailure } from "@/lib/api/mobile/errors";
import { addDays } from "@overload/shared/plan/calendar";
import { MAX_PAGE_SIZE } from "@overload/shared/pagination/pager";
import { createTestAccount, defaultAccount } from "./support/accounts";
import { getTestPrisma } from "./support/db";
import {
  createTestExercise,
  createTestMesocycle,
} from "./support/plan-factories";
import { pinDateTo } from "./support/clock";

/**
 * History → Workouts, the paged all-time archive, and the paged Exercise
 * History sessions (GainPeak 2.0 E5a; RD-E-70 to RD-E-75). Read-only: the
 * rows are inserted raw (test-only) to control dates and order; every
 * assertion is on what the reads compute.
 */

const db = () => getTestPrisma();

type Seed = {
  day: string;
  /** Wing-It by default; at most one open Wing-It workout per account. */
  kind?: "planned" | "wing_it";
  status?: "complete" | "in_progress";
  sets?: number;
};

/**
 * Wing-It workouts on the given days (each with one exercise and `sets`
 * sets, 3 by default; 0 for a started workout with nothing saved), in bulk.
 * Returns their ids in insertion order.
 */
async function seedWorkouts(
  account: Account,
  gymId: string,
  exerciseId: string,
  seeds: Seed[],
): Promise<string[]> {
  const sessions = seeds.map((s) => ({
    id: randomUUID(),
    userId: account.userId,
    kind: s.kind ?? ("wing_it" as const),
    gymId,
    performedOn: new Date(`${s.day}T00:00:00.000Z`),
    scheduledFor: new Date(`${s.day}T00:00:00.000Z`),
    status: s.status ?? "complete",
    completedAt:
      (s.status ?? "complete") === "complete"
        ? new Date(`${s.day}T18:00:00.000Z`)
        : null,
  }));
  await db().loggedSession.createMany({ data: sessions });
  const exercises = sessions.map((ls) => ({
    id: randomUUID(),
    userId: account.userId,
    loggedSessionId: ls.id,
    exerciseId,
    plannedExerciseId: exerciseId,
    gymId,
    // A planned workout's exercise keeps its plan snapshot (9x trigger).
    ...(ls.kind === "planned"
      ? { plannedSets: 6, targetRepMin: 5, targetRepMax: 8 }
      : {}),
  }));
  await db().loggedExercise.createMany({ data: exercises });
  await db().loggedSet.createMany({
    data: exercises.flatMap((le, i) =>
      Array.from({ length: seeds[i].sets ?? 3 }, (_, n) => ({
        userId: account.userId,
        loggedExerciseId: le.id,
        setNumber: n + 1,
        weightLbs: 135,
        reps: 5,
      })),
    ),
  });
  return sessions.map((s) => s.id);
}

/** The archive's expected order: newest day first, then id descending. */
function expectedOrder(rows: { id: string; day: string }[]): string[] {
  return [...rows]
    .sort((a, b) =>
      a.day === b.day ? (a.id < b.id ? 1 : -1) : a.day < b.day ? 1 : -1,
    )
    .map((r) => r.id);
}

/**
 * The account with a client that counts every query the read makes and
 * keeps each `findMany`'s `take`, so a test can prove the read is bounded
 * and makes no query per row.
 */
function counted(account: Account) {
  const calls: { model: string; method: string; take?: number }[] = [];
  const wrapModel = (model: string, delegate: object) =>
    new Proxy(delegate, {
      get(target, method: string) {
        const fn = Reflect.get(target, method);
        if (typeof fn !== "function") return fn;
        return (args?: { take?: number }) => {
          calls.push({ model, method, take: args?.take });
          return fn.apply(target, [args]);
        };
      },
    });
  const dbProxy = new Proxy(account.db, {
    get(target, prop: string) {
      const value = Reflect.get(target, prop);
      if (
        value &&
        typeof value === "object" &&
        typeof (value as { findMany?: unknown }).findMany === "function"
      ) {
        return wrapModel(prop, value);
      }
      return value;
    },
  });
  return { account: { ...account, db: dbProxy } as Account, calls };
}

let gymId: string;
let exerciseId: string;
let account: Account;

beforeEach(async () => {
  account = await createTestAccount();
  gymId = (await createGym(account, { name: "Downtown Gym" })).id;
  exerciseId = (
    await createTestExercise({
      name: "Archive Squat",
      isCustom: false,
      sourceId: randomUUID(),
    })
  ).id;
});

afterEach(() => {
  jest.useRealTimers();
});

describe("listWorkoutArchive", () => {
  it("an account with no workouts reads one empty page", async () => {
    const page = await listWorkoutArchive(account);
    expect(page).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
      items: [],
      filter: { year: null, month: null },
      years: [],
      monthsWithWorkouts: null,
      hasAnyWorkout: false,
    });
    // A filter on an empty account is still one empty page.
    const filtered = await listWorkoutArchive(account, {
      filter: { year: null, month: 3 },
    });
    expect([filtered.total, filtered.items]).toEqual([0, []]);
  });

  it("a single page: newest first, with its name, gym, date and sets", async () => {
    await seedWorkouts(account, gymId, exerciseId, [
      { day: "2025-03-02" },
      { day: "2025-03-09", sets: 5 },
      { day: "2025-02-23" },
    ]);
    const page = await listWorkoutArchive(account);
    expect(page.totalPages).toBe(1);
    expect(page.items.map((w) => w.dateIso)).toEqual([
      "2025-03-09",
      "2025-03-02",
      "2025-02-23",
    ]);
    expect(page.items[0]).toMatchObject({
      kind: "wing_it",
      gymName: "Downtown Gym",
      state: "complete",
      workingSetCount: 5,
      exerciseCount: 1,
    });
    expect(page.years).toEqual([2025]);
  });

  it("pages ten at a time with no duplicate or missing row, equal dates in a stable order", async () => {
    // 23 workouts; four share one day and three another.
    const days = [
      ...Array.from({ length: 16 }, (_, i) => addDays("2025-01-01", i * 3)),
      "2025-02-10",
      "2025-02-10",
      "2025-02-10",
      "2025-02-10",
      "2025-01-20",
      "2025-01-20",
      "2025-01-20",
    ];
    const ids = await seedWorkouts(
      account,
      gymId,
      exerciseId,
      days.map((day) => ({ day })),
    );
    const expected = expectedOrder(ids.map((id, i) => ({ id, day: days[i] })));

    const seen: string[] = [];
    for (const n of [1, 2, 3]) {
      const page = await listWorkoutArchive(account, { page: n });
      expect([page.page, page.total, page.totalPages]).toEqual([n, 23, 3]);
      expect(page.items.length).toBe(n < 3 ? 10 : 3);
      seen.push(...page.items.map((w) => w.loggedSessionId));
    }
    expect(seen).toEqual(expected);
    expect(new Set(seen).size).toBe(23);
    // The same read twice gives the same order.
    const again = await listWorkoutArchive(account, { page: 2 });
    expect(again.items.map((w) => w.loggedSessionId)).toEqual(
      expected.slice(10, 20),
    );

    // A page past the end is the last page; a huge size is the maximum.
    const past = await listWorkoutArchive(account, { page: 99 });
    expect([past.page, past.items.length]).toEqual([3, 3]);
    const wide = await listWorkoutArchive(account, { pageSize: 500 });
    expect([wide.pageSize, wide.totalPages, wide.items.length]).toEqual([
      MAX_PAGE_SIZE,
      1,
      23,
    ]);
  });

  it("lists an unfinished workout with a saved set, never one with nothing in it", async () => {
    const [done, started, empty] = await seedWorkouts(
      account,
      gymId,
      exerciseId,
      [
        { day: "2025-05-01" },
        { day: "2025-05-03", status: "in_progress", sets: 1 },
        { day: "2025-05-05", status: "in_progress", sets: 0, kind: "planned" },
      ],
    );
    const page = await listWorkoutArchive(account);
    expect(page.items.map((w) => [w.loggedSessionId, w.state])).toEqual([
      [started, "in_progress"],
      [done, "complete"],
    ]);
    expect(page.items.map((w) => w.loggedSessionId)).not.toContain(empty);
    expect(page.total).toBe(2);
  });

  it("filters by year, by month and year, and by month across years", async () => {
    await seedWorkouts(account, gymId, exerciseId, [
      { day: "2023-03-14" },
      { day: "2024-03-01" },
      { day: "2024-03-31" },
      { day: "2024-04-01" },
      { day: "2024-11-20" },
      { day: "2025-03-05" },
    ]);
    const all = await listWorkoutArchive(account);
    expect(all.years).toEqual([2025, 2024, 2023]);
    expect(all.monthsWithWorkouts).toBeNull();

    const y2024 = await listWorkoutArchive(account, {
      filter: { year: 2024, month: null },
    });
    expect(y2024.items.map((w) => w.dateIso)).toEqual([
      "2024-11-20",
      "2024-04-01",
      "2024-03-31",
      "2024-03-01",
    ]);
    expect(y2024.monthsWithWorkouts).toEqual([3, 4, 11]);
    // The year list never narrows with the filter.
    expect(y2024.years).toEqual([2025, 2024, 2023]);

    const march2024 = await listWorkoutArchive(account, {
      filter: { year: 2024, month: 3 },
    });
    expect(march2024.items.map((w) => w.dateIso)).toEqual([
      "2024-03-31",
      "2024-03-01",
    ]);
    expect(march2024.filter).toEqual({ year: 2024, month: 3 });

    const everyMarch = await listWorkoutArchive(account, {
      filter: { year: null, month: 3 },
    });
    expect(everyMarch.items.map((w) => w.dateIso)).toEqual([
      "2025-03-05",
      "2024-03-31",
      "2024-03-01",
      "2023-03-14",
    ]);

    const none = await listWorkoutArchive(account, {
      filter: { year: 2025, month: 7 },
    });
    expect([none.total, none.totalPages, none.items]).toEqual([0, 1, []]);
    expect(none.hasAnyWorkout).toBe(true);
  });

  it("dates a workout by the account's day: 23:30 on Mar 31 in Los Angeles stays in March", async () => {
    const la = await createTestAccount("America/Los_Angeles");
    const laGym = await createGym(la, { name: "Venice Gym" });
    // 2025-04-01 06:30 UTC is 23:30 on Mar 31 in Los Angeles (PDT).
    pinDateTo(new Date("2025-04-01T06:30:00.000Z"));
    const { loggedSessionId } = await startWingItWorkout(la, {
      gymId: laGym.id,
    });
    jest.useRealTimers();
    const le = await db().loggedExercise.create({
      data: {
        userId: la.userId,
        loggedSessionId,
        exerciseId,
        plannedExerciseId: exerciseId,
        gymId: laGym.id,
      },
    });
    await db().loggedSet.create({
      data: {
        userId: la.userId,
        loggedExerciseId: le.id,
        setNumber: 1,
        weightLbs: 135,
        reps: 5,
      },
    });

    const march = await listWorkoutArchive(la, {
      filter: { year: 2025, month: 3 },
    });
    expect(march.items.map((w) => [w.loggedSessionId, w.dateIso])).toEqual([
      [loggedSessionId, "2025-03-31"],
    ]);
    const april = await listWorkoutArchive(la, {
      filter: { year: 2025, month: 4 },
    });
    expect(april.items).toEqual([]);
    expect(march.monthsWithWorkouts).toEqual([3]);
  });

  it("three years at four a week: bounded queries, none per row, the same count on any page", async () => {
    const days: string[] = [];
    for (let w = 0; w < 52 * 3; w++) {
      for (const d of [0, 1, 3, 5]) days.push(addDays("2023-01-02", w * 7 + d));
    }
    expect(days.length).toBe(624);
    await seedWorkouts(
      account,
      gymId,
      exerciseId,
      days.map((day) => ({ day, sets: 4 })),
    );

    const first = counted(account);
    const started = Date.now();
    const page1 = await listWorkoutArchive(first.account);
    const elapsed = Date.now() - started;
    expect([page1.total, page1.totalPages, page1.items.length]).toEqual([
      624, 63, 10,
    ]);
    // Generous: the point is no per-row work, not a benchmark.
    expect(elapsed).toBeLessThan(5000);

    const last = counted(account);
    const page63 = await listWorkoutArchive(last.account, { page: 63 });
    expect(page63.items.length).toBe(4);
    expect(page63.items.at(-1)?.dateIso).toBe("2023-01-02");

    const filtered = counted(account);
    await listWorkoutArchive(filtered.account, {
      page: 2,
      pageSize: 500,
      filter: { year: 2024, month: null },
    });

    for (const run of [first, last]) {
      // aggregate + count + one probe per year (3) + the page.
      expect(run.calls.map((c) => c.method).sort()).toEqual(
        [
          "aggregate",
          "count",
          "findFirst",
          "findFirst",
          "findFirst",
          "findMany",
        ].sort(),
      );
    }
    // With a year: plus the year's distinct days for the Month menu.
    expect(filtered.calls).toHaveLength(7);
    for (const run of [first, last, filtered]) {
      const page = run.calls.filter(
        (c) => c.method === "findMany" && c.take !== undefined,
      );
      expect(page).toHaveLength(1);
      expect(page[0].take).toBeLessThanOrEqual(MAX_PAGE_SIZE);
      expect(run.calls.every((c) => c.model === "loggedSession")).toBe(true);
    }
  });
});

describe("the mobile API's paging parameters", () => {
  it("names a malformed parameter in a 400; a page past the end is clamped", async () => {
    await seedWorkouts(account, gymId, exerciseId, [{ day: "2025-01-05" }]);
    for (const [query, field] of [
      ["page=0", "page"],
      ["page=abc", "page"],
      ["page=1.5", "page"],
      ["pageSize=51", "pageSize"],
      ["pageSize=0", "pageSize"],
      ["month=13", "month"],
      ["month=0", "month"],
      ["year=99", "year"],
    ] as const) {
      const error = await readWorkoutArchive(
        account,
        new URLSearchParams(query),
      ).catch((e: unknown) => e);
      expect(error).toBeInstanceOf(ApiFailure);
      expect((error as ApiFailure).status).toBe(400);
      expect((error as ApiFailure).code).toBe("validation_error");
      expect(Object.keys((error as ApiFailure).details ?? {})).toEqual([field]);
    }
    const past = await readWorkoutArchive(
      account,
      new URLSearchParams("page=40&pageSize=50&year=2025&month=1"),
    );
    expect([past.page, past.pageSize, past.items.length]).toEqual([1, 50, 1]);
  });
});

describe("Exercise History sessions, paged (RD-E-74)", () => {
  async function trainBench(who: Account, count: number) {
    const meso = await createTestMesocycle({
      userId: who.userId,
      name: "Paged Block",
      status: "active",
      startDate: new Date("2025-01-06T00:00:00Z"),
    });
    const bench = await createTestExercise({
      name: "Paged Bench",
      isCustom: false,
      sourceId: randomUUID(),
    });
    for (let i = 0; i < count; i++) {
      const day = addDays("2025-01-06", i * 2);
      const ls = await db().loggedSession.create({
        data: {
          userId: who.userId,
          mesocycleId: meso.id,
          performedOn: new Date(`${day}T00:00:00Z`),
          scheduledFor: new Date(`${day}T00:00:00Z`),
          status: "complete",
        },
      });
      const le = await db().loggedExercise.create({
        data: {
          userId: who.userId,
          loggedSessionId: ls.id,
          exerciseId: bench.id,
          plannedExerciseId: bench.id,
          plannedSets: 2,
          targetRepMin: 5,
          targetRepMax: 8,
        },
      });
      await db().loggedSet.createMany({
        data: [1, 2].map((n) => ({
          userId: who.userId,
          loggedExerciseId: le.id,
          setNumber: n,
          weightLbs: 135 + i * 5,
          reps: 5 + (i % 3),
        })),
      });
    }
    return bench.id;
  }

  it("an old client's read is the legacy shape; a paged read adds the page and keeps every record", async () => {
    const lifter = await defaultAccount();
    const bench = await trainBench(lifter, 23);

    // The app before E5a: no sessionsPage, no `page` key, the recent ten.
    const legacy = await readExerciseHistory(
      lifter,
      bench,
      new URLSearchParams(),
    );
    expect("page" in legacy.history.sessions).toBe(false);
    expect(legacy.history.sessions.rows).toHaveLength(10);
    expect(legacy.history.sessions.total).toBe(23);
    const all = await readExerciseHistory(
      lifter,
      bench,
      new URLSearchParams("sessions=all"),
    );
    expect("page" in all.history.sessions).toBe(false);
    expect(all.history.sessions.rows).toHaveLength(23);

    const pages = await Promise.all(
      [1, 2, 3].map((n) =>
        readExerciseHistory(
          lifter,
          bench,
          new URLSearchParams(`sessionsPage=${n}`),
        ),
      ),
    );
    expect(pages.map((p) => p.history.sessions.page)).toEqual([
      { page: 1, pageSize: 10, total: 23, totalPages: 3 },
      { page: 2, pageSize: 10, total: 23, totalPages: 3 },
      { page: 3, pageSize: 10, total: 23, totalPages: 3 },
    ]);
    const ids = pages.flatMap((p) =>
      p.history.sessions.rows.map((r) => r.loggedExerciseId),
    );
    expect(ids).toEqual(
      all.history.sessions.rows.map((r) => r.loggedExerciseId),
    );
    // Records, trend and Next time are computed over every session, on any
    // page: identical to the legacy read.
    for (const p of pages) {
      expect(p.history.records).toEqual(legacy.history.records);
      expect(p.history.trend).toEqual(legacy.history.trend);
      expect(p.history.next).toEqual(legacy.history.next);
    }
    // A page past the end is the last; malformed is a 400.
    const past = await readExerciseHistory(
      lifter,
      bench,
      new URLSearchParams("sessionsPage=9"),
    );
    expect(past.history.sessions.page?.page).toBe(3);
    const bad = await readExerciseHistory(
      lifter,
      bench,
      new URLSearchParams("sessionsPage=x"),
    ).catch((e: unknown) => e);
    expect((bad as ApiFailure).details).toEqual({
      sessionsPage: "Use a whole number from 1.",
    });
  });

  it("a Free account's paged read still withholds every Pro value", async () => {
    const free = await createTestAccount("UTC", randomUUID(), {
      entitlement: "none",
    });
    const bench = await trainBench(free, 12);
    const page2 = await readExerciseHistory(
      free,
      bench,
      new URLSearchParams("sessionsPage=2"),
    );
    expect(page2.history.sessions.rows).toHaveLength(2);
    expect(page2.history.trend.e1rm).toBeNull();
    expect(
      page2.history.records?.kind === "loaded"
        ? page2.history.records.repRecords
        : null,
    ).toBeNull();
  });
});
