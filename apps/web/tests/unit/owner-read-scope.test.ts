/**
 * Overload 2.0 C — the owner read scope (spec §8.1, §14.4 "Runtime refusal
 * (S3)", §15; RD-C-53, RD-C-61). Its client allows exactly the four reads on
 * the four models and throws OwnerScopeViolation on everything else, at
 * runtime; its type refuses a write and refuses to stand in for an Account;
 * an invalid stored time zone becomes UTC.
 */
jest.mock("@/lib/db", () => ({ prisma: {} }));

const calls: string[] = [];
function fakeDelegate(model: string) {
  const out: Record<string, (args?: unknown) => Promise<string>> = {};
  for (const op of [
    "findUnique",
    "findUniqueOrThrow",
    "findFirst",
    "findFirstOrThrow",
    "findMany",
    "count",
    "aggregate",
    "groupBy",
    "create",
    "createMany",
    "createManyAndReturn",
    "update",
    "updateMany",
    "updateManyAndReturn",
    "upsert",
    "delete",
    "deleteMany",
  ]) {
    out[op] = async (args?: unknown) => {
      calls.push(`${model}.${op} ${JSON.stringify(args ?? null)}`);
      return `${model}.${op}`;
    };
  }
  return out;
}
const fakeClient = () => {
  const client: Record<string, unknown> = {};
  for (const m of [
    "loggedSession",
    "loggedExercise",
    "exercise",
    "mesocycle",
    "loggedSet",
    "goal",
    "gym",
    "profile",
    "session",
    "sessionExercise",
    "cardioLog",
    "friendship",
  ])
    client[m] = fakeDelegate(m);
  for (const raw of [
    "$queryRaw",
    "$queryRawUnsafe",
    "$executeRaw",
    "$executeRawUnsafe",
    "$transaction",
    "$extends",
    "$connect",
    "$disconnect",
    "$on",
    "$use",
  ])
    client[raw] = () => {
      calls.push(raw);
      return Promise.resolve(raw);
    };
  return client;
};

const created: string[] = [];
jest.mock("@/lib/data/account-db", () => ({
  createAccountClient: (userId: string) => {
    created.push(userId);
    return fakeClient();
  },
}));

import type { Account } from "@/lib/data/account";
import {
  OWNER_READ_MODELS,
  OWNER_READ_OPERATIONS,
  OWNER_READ_RELATION_TARGETS,
  OwnerScopeViolation,
  ownerReadScope,
  readOnlyClient,
  selfReadScope,
  type OwnerReadDb,
  type OwnerReadScope,
} from "@/lib/data/owner-read-scope";
import type { AccountClient } from "@/lib/data/account-db";
import { showcaseFacts as realShowcaseFacts } from "@/lib/profile/showcase";
import type { showcaseFacts } from "@/lib/profile/showcase";
import { SHOWCASE_CATEGORIES } from "@overload/shared/profile/showcase";
import {
  addDays,
  parseIsoDate,
  todayIso,
} from "@overload/shared/plan/calendar";
import type { getMyVisibility, setVisibility } from "@/lib/profile/showcase";
import type { logSet } from "@/lib/logging/logged-sets";
import type { NewBestReadDb } from "@/lib/progression/logged-exercise-list";

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;

const OWNER = "4f0c6b1e-1d2a-4b7c-9a55-3f1e2d3c4b5a";

beforeEach(() => {
  calls.length = 0;
  created.length = 0;
});

describe("the runtime client allows only the four reads on the four models", () => {
  const db = () =>
    readOnlyClient(
      fakeClient() as unknown as AccountClient,
    ) as unknown as Record<
      string,
      Record<string, (args?: unknown) => Promise<unknown>>
    >;

  it("passes each allowed read through, with its arguments", async () => {
    const client = db();
    for (const model of OWNER_READ_MODELS)
      for (const op of OWNER_READ_OPERATIONS)
        await expect(client[model][op]({ where: { x: 1 } })).resolves.toBe(
          `${model}.${op}`,
        );
    expect(calls).toHaveLength(16);
    expect(calls[0]).toBe('loggedSession.findUnique {"where":{"x":1}}');
  });

  it.each([
    "create",
    "createMany",
    "createManyAndReturn",
    "update",
    "updateMany",
    "updateManyAndReturn",
    "upsert",
    "delete",
    "deleteMany",
    "aggregate",
    "groupBy",
    "findUniqueOrThrow",
    "findFirstOrThrow",
  ])("refuses %s on every allowed model, before reaching the client", (op) => {
    const client = db();
    for (const model of OWNER_READ_MODELS) {
      expect(() => client[model][op]).toThrow(OwnerScopeViolation);
    }
    expect(calls).toEqual([]);
  });

  it.each([
    "loggedSet",
    "goal",
    "gym",
    "profile",
    "session",
    "sessionExercise",
    "cardioLog",
    "friendship",
    "anyOtherModel",
  ])("refuses the %s model", (model) => {
    expect(() => db()[model]).toThrow(OwnerScopeViolation);
  });

  it.each([
    "$queryRaw",
    "$queryRawUnsafe",
    "$executeRaw",
    "$executeRawUnsafe",
    "$transaction",
    "$extends",
    "$connect",
    "$on",
  ])("refuses %s", (raw) => {
    expect(() => db()[raw]).toThrow(OwnerScopeViolation);
    expect(calls).toEqual([]);
  });

  it("can't be changed: no property can be set or defined", () => {
    const client = db() as unknown as Record<string, unknown>;
    expect(() => {
      client.loggedSet = {};
    }).toThrow(OwnerScopeViolation);
    expect(() => {
      (client.loggedSession as Record<string, unknown>).create = () => 1;
    }).toThrow(OwnerScopeViolation);
    expect(() =>
      Object.defineProperty(client, "goal", { value: {} }),
    ).toThrow();
  });

  it("is never mistaken for a promise", () => {
    expect((db() as unknown as { then?: unknown }).then).toBeUndefined();
  });
});

describe("ownerReadScope and selfReadScope", () => {
  it("ownerReadScope scopes a client to the owner and validates the zone", () => {
    const s = ownerReadScope(OWNER, "America/Chicago");
    expect(created).toEqual([OWNER]);
    expect([s.kind, s.ownerId, s.timeZone]).toEqual([
      "owner-read",
      OWNER,
      "America/Chicago",
    ]);
    expect(Object.isFrozen(s)).toBe(true);
    expect(() => (s.db as unknown as Record<string, unknown>).profile).toThrow(
      OwnerScopeViolation,
    );
  });

  it.each(["Not/AZone", "", "utc+5", "Mars/Olympus"])(
    "an invalid stored zone (%p) becomes UTC (RD-C-61)",
    (zone) => {
      expect(ownerReadScope(OWNER, zone).timeZone).toBe("UTC");
    },
  );

  it("selfReadScope wraps the acting account's own client, read-only", async () => {
    const account = {
      userId: OWNER,
      timeZone: "Asia/Tokyo",
      db: fakeClient(),
    } as unknown as Account;
    const s = selfReadScope(account);
    expect(created).toEqual([]);
    expect([s.ownerId, s.timeZone]).toEqual([OWNER, "Asia/Tokyo"]);
    await expect(
      (
        s.db as unknown as Record<string, Record<string, () => unknown>>
      ).mesocycle.findFirst(),
    ).resolves.toBe("mesocycle.findFirst");
    expect(
      () =>
        (s.db as unknown as Record<string, Record<string, unknown>>).mesocycle
          .update,
    ).toThrow(OwnerScopeViolation);
  });
});

describe("the types keep a scope out of every write (spec §14.4)", () => {
  it("showcaseFacts takes an OwnerReadScope; a scope is not an Account", () => {
    const param: Equal<Parameters<typeof showcaseFacts>[0], OwnerReadScope> =
      true;
    expect(param).toBe(true);
    const scope = {} as OwnerReadScope;
    const check = () => {
      // @ts-expect-error a scope is not an Account (no write accepts it)
      const asAccount: Account = scope;
      // @ts-expect-error the owner's own settings are read through an Account only
      void ((g: typeof getMyVisibility) => g(scope));
      // @ts-expect-error a visibility write takes an Account
      void ((w: typeof setVisibility) => w(scope, "workout_count", "friends"));
      // @ts-expect-error a set is logged only by an Account
      void ((l: typeof logSet) => l(scope, {} as never));
      return asAccount;
    };
    expect(typeof check).toBe("function");
  });

  it("the client type has no write, no raw query and no other model", () => {
    const check = (db: OwnerReadDb) => {
      // @ts-expect-error no create
      void db.loggedSession.create;
      // @ts-expect-error no update
      void db.mesocycle.update;
      // @ts-expect-error no delete
      void db.loggedExercise.deleteMany;
      // @ts-expect-error no other model
      void db.loggedSet;
      // @ts-expect-error no raw query
      void db.$queryRaw;
      // @ts-expect-error no transaction
      void db.$transaction;
      return db;
    };
    expect(typeof check).toBe("function");
  });

  it("the new-best core accepts the read-only client", () => {
    const fits: OwnerReadDb extends NewBestReadDb ? true : false = true;
    expect(fits).toBe(true);
  });
});

/* ----------------------------------------- relation traversal (review S1) */

describe("relations reach only the training models (security review 1, S1)", () => {
  const db = () =>
    readOnlyClient(
      fakeClient() as unknown as AccountClient,
    ) as unknown as Record<
      string,
      Record<string, (args?: unknown) => Promise<unknown>>
    >;
  const refused = (model: string, op: string, args: unknown) => {
    expect(() => db()[model][op](args)).toThrow(OwnerScopeViolation);
    // Thrown before the client: no query ran.
    expect(calls).toEqual([]);
  };

  it("the targets are the five training models, and never Profile", () => {
    expect([...OWNER_READ_RELATION_TARGETS].sort()).toEqual([
      "Exercise",
      "LoggedExercise",
      "LoggedSession",
      "LoggedSet",
      "Mesocycle",
    ]);
  });

  it("a nested profile select throws (friends' names, invitation snapshots)", () => {
    refused("loggedSession", "findFirst", {
      select: {
        profile: {
          select: {
            friendshipsLow: {
              select: { high: { select: { firstName: true } } },
            },
          },
        },
      },
    });
    refused("loggedExercise", "findMany", {
      select: {
        loggedSession: { select: { profile: { select: { bio: true } } } },
      },
    });
    refused("mesocycle", "findFirst", { select: { profile: true } });
  });

  it("a nested profile include throws", () => {
    refused("loggedSession", "findMany", { include: { profile: true } });
    refused("loggedExercise", "findMany", {
      include: { loggedSession: { include: { profile: true } } },
    });
  });

  it("a profile relation filter in where throws, at any depth", () => {
    refused("loggedSession", "findFirst", {
      where: { profile: { blockedBy: { some: {} } } },
    });
    refused("loggedSession", "count", {
      where: { AND: [{ status: "complete" }, { profile: { is: {} } }] },
    });
    refused("loggedExercise", "findMany", {
      where: { loggedSession: { is: { profile: { username: "x" } } } },
    });
    refused("loggedExercise", "findMany", {
      where: { sets: { some: { NOT: { loggedExercise: { gym: {} } } } } },
    });
  });

  it("a relation filter mixing is/isNot/some with plain fields is walked in every part", () => {
    refused("loggedExercise", "findMany", {
      where: {
        loggedSession: {
          is: { profile: { username: "x" } },
          status: "complete",
        },
      },
    });
    refused("loggedExercise", "findMany", {
      where: {
        loggedSession: { status: "complete", isNot: { profile: { is: {} } } },
      },
    });
    refused("loggedSession", "findMany", {
      where: {
        loggedExercises: { some: { profile: { is: {} } }, every: {} },
      },
    });
    // The plain part of a mixed filter is walked too.
    refused("loggedExercise", "findMany", {
      where: { loggedSession: { is: {}, profile: { is: {} } } },
    });
    // A mixed filter on allowed models passes and reaches the client.
    db().loggedExercise.findMany({
      where: {
        loggedSession: { is: { status: "complete" }, mesocycleId: "m" },
      },
    });
    expect(calls).toHaveLength(1);
  });

  it("orderBy, cursor and _count can't reach another model either", () => {
    refused("loggedSession", "findMany", {
      orderBy: { profile: { username: "asc" } },
    });
    refused("loggedSession", "findMany", { select: { _count: true } });
    refused("loggedExercise", "findMany", {
      select: { _count: { select: { goals: true } } },
    });
    refused("loggedSession", "findMany", {
      cursor: { id: "x", profile: { is: {} } },
    });
  });

  it("no relation out of the shared Exercise, and no unknown argument", () => {
    refused("exercise", "findMany", { select: { loggedExercises: true } });
    refused("exercise", "findMany", {
      where: { loggedExercises: { some: {} } },
    });
    refused("loggedSession", "findMany", { relationLoadStrategy: "join" });
    refused("loggedSession", "findMany", "not an object");
  });

  it("every query showcaseFacts really makes passes, and reaches the client", async () => {
    const today = todayIso("UTC");
    const row = {
      id: "le1",
      exerciseId: "ex1",
      gymId: null,
      plannedSets: 1,
      targetRepMin: 5,
      targetRepMax: 8,
      loggedSessionId: "s1",
      sets: [{ id: "set1", setNumber: 1, weightLbs: 100, reps: 5, rir: null }],
      loggedSession: {
        status: "complete",
        scheduledFor: parseIsoDate(addDays(today, -3)),
        mesocycle: null,
      },
      exercise: {
        equipmentType: "barbell",
        name: "Barbell Bench Press",
        isCustom: false,
      },
    };
    const earlier = {
      ...row,
      id: "le0",
      loggedSessionId: "s0",
      sets: [{ id: "set0", setNumber: 1, weightLbs: 90, reps: 5, rir: null }],
      loggedSession: {
        ...row.loggedSession,
        scheduledFor: parseIsoDate(addDays(today, -10)),
      },
    };
    const seen: string[] = [];
    const recording = (model: string, answer: (args: unknown) => unknown) =>
      Object.fromEntries(
        OWNER_READ_OPERATIONS.map((op) => [
          op,
          async (args: unknown) => {
            seen.push(`${model}.${op}`);
            return answer(args);
          },
        ]),
      );
    const client = {
      loggedSession: recording("loggedSession", (a) =>
        (a as { select?: unknown }).select ? [{ id: "s1" }] : 7,
      ),
      // The targets; then the history (with an earlier, lighter performance,
      // so the target is a new best); then the lift read.
      loggedExercise: recording("loggedExercise", () =>
        seen.filter((c) => c === "loggedExercise.findMany").length === 2
          ? [row, earlier]
          : [row],
      ),
      exercise: recording("exercise", () => []),
      mesocycle: recording("mesocycle", () => ({
        startDate: parseIsoDate(addDays(today, -10)),
        lengthWeeks: 6,
      })),
    };
    const scope: OwnerReadScope = {
      kind: "owner-read",
      ownerId: OWNER,
      timeZone: "UTC",
      db: readOnlyClient(client as unknown as AccountClient),
    };
    await expect(
      realShowcaseFacts(scope, new Set(SHOWCASE_CATEGORIES)),
    ).resolves.toEqual({
      recentBests: [{ exerciseName: "Barbell Bench Press" }],
      workoutCount: 7,
      currentBlock: { week: 2, weeks: 6 },
    });
    expect([...new Set(seen)].sort()).toEqual([
      "loggedExercise.findMany",
      "loggedSession.count",
      "loggedSession.findMany",
      "mesocycle.findFirst",
    ]);
    // The targets, the history and the lift read: three loggedExercise reads.
    expect(seen.filter((c) => c === "loggedExercise.findMany")).toHaveLength(3);
  });
});
