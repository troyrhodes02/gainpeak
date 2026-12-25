/**
 * Overload 2.0 C — the visibility matrix (spec §14.1; RD-C-17, RD-C-22,
 * RD-C-51, RD-C-52, RD-C-53, RD-C-59, RD-C-65; CLAUDE.md testing priority 1).
 *
 * Owner A trains through the app's write modules (showcase-world.ts). For
 * each of the eight combinations of A's three settings, with A discoverable
 * and A private, every viewer reads A through E4 (`GET
 * /people/{username}/showcase`) and `friendShowcase`: only an accepted,
 * unblocked, active friend receives a category, only when A chose Friends,
 * only the allowed fields; every other relationship gets `{}` or the exact
 * not-found answer `GET /people/{username}` gives it.
 *
 * Reading of the block rows (RD-C-68): RD-C-22 answers the VIEWER's own block
 * first, so a viewer who blocked A (G, and H, who also was blocked by A) reads
 * A as blocked, 200 `{}`; a viewer A blocked and who did not block back (F)
 * gets the not-found answer. §14.3 pins the same.
 *
 * Route handlers are called directly with real Requests against the
 * throwaway test database; only Supabase Auth's token check is replaced, as
 * in mobile-api.int.test.ts ("t.<userId>.s" verifies as that user). The
 * application's Prisma client is replaced by one with query logging on, so a
 * denied path can be shown to read no training table (RD-C-52).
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

/** Every SQL statement the application's client sent, in order. */
const mockQueries: string[] = [];
/** The bound parameters of each statement in `mockQueries`, same order. */
const mockQueryParams: string[] = [];
jest.mock("@/lib/db", () => {
  const { PrismaClient } = jest.requireActual("@prisma/client");
  const { PrismaPg } = jest.requireActual("@prisma/adapter-pg");
  const { assertTestDatabaseUrl } = jest.requireActual(
    "../support/assert-test-db",
  );
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: assertTestDatabaseUrl() }),
    log: [{ emit: "event", level: "query" }],
  });
  client.$on("query", (e: { query: string; params: string }) => {
    mockQueries.push(e.query);
    mockQueryParams.push(e.params);
  });
  return { prisma: client };
});
jest.mock("@/lib/data/owner-read-scope", () => {
  const actual = jest.requireActual("@/lib/data/owner-read-scope");
  return { ...actual, ownerReadScope: jest.fn(actual.ownerReadScope) };
});
jest.mock("@/lib/data/account-db", () => {
  const actual = jest.requireActual("@/lib/data/account-db");
  return {
    ...actual,
    createAccountClient: jest.fn(actual.createAccountClient),
  };
});
jest.mock("@/lib/profile/showcase", () => {
  const actual = jest.requireActual("@/lib/profile/showcase");
  return { ...actual, showcaseFacts: jest.fn(actual.showcaseFacts) };
});
/** When true, every entitlement read throws (the Free/Pro sameness case). */
let mockEntitlementDown = false;
jest.mock("@/lib/entitlements/resolve", () => {
  const actual = jest.requireActual("@/lib/entitlements/resolve");
  const down =
    <A extends unknown[], R>(fn: (...a: A) => R) =>
    (...a: A): R => {
      if (mockEntitlementDown) throw new Error("entitlement read failed");
      return fn(...a);
    };
  return {
    ...actual,
    computeEntitlement: down(actual.computeEntitlement),
    resolveEntitlement: down(actual.resolveEntitlement),
    resolveRequestEntitlement: down(actual.resolveRequestEntitlement),
    entitlementFor: down(actual.entitlementFor),
  };
});

import type { Account } from "@/lib/data/account";
import { prisma as appPrisma } from "@/lib/db";
import { friendShowcase } from "@/lib/data/social-access";
import { ownerReadScope } from "@/lib/data/owner-read-scope";
import { createAccountClient } from "@/lib/data/account-db";
import { getMyShowcase, showcaseFacts } from "@/lib/profile/showcase";
import {
  acceptFriendRequest,
  block,
  endRelationship,
  sendFriendRequest,
} from "@/lib/social/friends";
import { addSessionExercise } from "@/lib/plan/sessions";
import { startOrResumeWorkout } from "@/lib/logging/sessions";
import {
  completeWorkoutAndReconcile,
  editLoggedSetAndReconcile,
  logSetAndReconcile,
} from "@/lib/logging/workflows";
import { GET as personRoute } from "@/app/api/mobile/v1/people/[username]/route";
import { GET as friendShowcaseRoute } from "@/app/api/mobile/v1/people/[username]/showcase/route";
import { GET as myShowcaseRoute } from "@/app/api/mobile/v1/me/showcase/route";
import {
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { addDays, isoWeekday, todayIso } from "@overload/shared/plan/calendar";
import { pinDateTo, releaseRunDay, resumeRunDay } from "../support/clock";
import { getTestPrisma } from "../support/db";
import { snapshotAccount } from "./support";
import {
  BLOCK_NAME,
  CUSTOM_NAME,
  EXPECTED_ALL,
  GYM_NAME,
  SESSION_NAME,
  VIEWERS,
  noon,
  setDiscoverable,
  show,
  showcaseWorld,
  type ShowcaseWorld,
  type Viewer,
} from "./showcase-world";

type Handler = (
  request: Request,
  route: { params: Promise<never> },
) => Promise<Response>;

const tokenFor = (userId: string) => `t.${userId}.s`;

async function call(handler: Handler, token: string, params = {}) {
  const res = await handler(
    new Request("http://localhost/api/mobile/v1/x", {
      method: "GET",
      headers: {
        "x-overload-app-version": "9.0.0",
        authorization: `Bearer ${token}`,
      },
    }),
    { params: Promise.resolve(params) } as { params: Promise<never> },
  );
  const text = await res.text();
  return { status: res.status, text, body: text ? JSON.parse(text) : null };
}

/**
 * A username no account holds. World usernames are `${k}${k}_${tag}` for a
 * single letter k (so `zz_${tag}` is Z's own name: the first run's collision);
 * "nobody_" can't be one of them.
 */
const missingName = (w: ShowcaseWorld) => `nobody_${w.tag}`;

/** E4 and `GET /people/{username}`, as `viewer`, for `username`. */
const e4 = (viewer: Account, username: string) =>
  call(friendShowcaseRoute as Handler, tokenFor(viewer.userId), { username });
const person = (viewer: Account, username: string) =>
  call(personRoute as Handler, tokenFor(viewer.userId), { username });

/** The expected answer for B when A shows exactly `shown`. */
function expectedFor(shown: readonly ShowcaseCategory[]) {
  const out: Record<string, unknown> = {};
  if (shown.includes("recent_bests"))
    out.recentBests = EXPECTED_ALL.recentBests;
  if (shown.includes("workout_count"))
    out.workoutCount = EXPECTED_ALL.workoutCount;
  if (shown.includes("current_block"))
    out.currentBlock = EXPECTED_ALL.currentBlock;
  return out;
}

/** All eight subsets of the three categories. */
const COMBINATIONS: ShowcaseCategory[][] = [0, 1, 2, 3, 4, 5, 6, 7].map((m) =>
  SHOWCASE_CATEGORIES.filter((_, i) => m & (1 << i)),
);

/** Strings of A's that no other account's answer may carry. */
function canaries(w: ShowcaseWorld): string[] {
  return [
    w.accounts.a.userId,
    w.plan.meso.id,
    w.plan.gym.id,
    w.plan.press.id,
    BLOCK_NAME,
    CUSTOM_NAME,
    GYM_NAME,
    SESSION_NAME,
    "Canary Rowing",
    "Canary Draft",
    "Canary Archive",
    "9437.5",
  ];
}

const noCanary = (w: ShowcaseWorld, text: string) => {
  for (const c of canaries(w))
    expect([c, text.includes(c)]).toEqual([c, false]);
};

/**
 * What each viewer must get from E4 for A (RD-C-68): "showcase" (the friend
 * answer), "empty" (200 `{}`), "missing" (the not-found answer of `GET
 * /people/{A}`, byte for byte) or "suspended" (the pipeline's 403).
 */
function expectedKind(
  v: Viewer,
  discoverable: boolean,
): "showcase" | "empty" | "missing" | "suspended" {
  switch (v) {
    case "b":
    case "z":
      return "showcase";
    case "c":
    case "d":
    case "g":
    case "h":
      return "empty";
    case "e":
    case "x":
      return discoverable ? "empty" : "missing";
    case "f":
      return "missing";
    case "s":
      return "suspended";
  }
}

describe("the visibility matrix (§14.1)", () => {
  it("every combination × discoverability × viewer gets exactly its answer", async () => {
    const w = await showcaseWorld();
    const { a } = w.accounts;
    const missing404 = missingName(w);
    for (const discoverable of [true, false]) {
      await setDiscoverable(a, discoverable);
      for (const shown of COMBINATIONS) {
        await show(a, shown);
        const label = `${discoverable ? "discoverable" : "private"} [${shown.join(",")}]`;
        for (const v of VIEWERS) {
          const viewer = w.accounts[v];
          const kind = expectedKind(v, discoverable);
          const res = await e4(viewer, w.names.a);
          const profile = await person(viewer, w.names.a);
          const lib = await friendShowcase(viewer, w.names.a);
          const at = [label, v];
          if (kind === "suspended") {
            expect([...at, res.status, res.body.error.code]).toEqual([
              ...at,
              403,
              "account_suspended",
            ]);
            // Review N5: the library refuses a suspended viewer as well.
            expect([...at, lib]).toEqual([...at, null]);
            continue;
          }
          if (kind === "missing") {
            const missing = await e4(viewer, missing404);
            expect([...at, res.status]).toEqual([...at, 404]);
            expect([...at, res.text]).toEqual([...at, missing.text]);
            // Exactly as GET /people/{A} answers this viewer.
            expect([...at, profile.status, profile.text]).toEqual([
              ...at,
              404,
              res.text,
            ]);
            expect([...at, lib]).toEqual([...at, null]);
            continue;
          }
          expect([...at, profile.status]).toEqual([...at, 200]);
          const want = kind === "showcase" ? expectedFor(shown) : {};
          expect([...at, res.status, res.body]).toEqual([...at, 200, want]);
          expect([...at, lib]).toEqual([...at, want]);
          noCanary(w, res.text);
        }
        // A's own E4 is `{}` (self); A's E3 equals what B receives.
        const self = await e4(a, w.names.a);
        expect([label, self.status, self.body]).toEqual([label, 200, {}]);
        const mine = await call(myShowcaseRoute as Handler, tokenFor(a.userId));
        const asB = await e4(w.accounts.b, w.names.a);
        expect([label, mine.text]).toEqual([label, asB.text]);
        expect(await getMyShowcase(a)).toEqual(expectedFor(shown));
      }
    }
  });

  it("A's view of those it blocked is `{}`; of one who blocked it, not found", async () => {
    const w = await showcaseWorld();
    const { a } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    for (const v of ["f", "h"] as const) {
      const r = await e4(a, w.names[v]);
      expect([v, r.status, r.body]).toEqual([v, 200, {}]);
    }
    const g = await e4(a, w.names.g);
    const missing = await e4(a, missingName(w));
    expect([g.status, g.text]).toEqual([404, missing.text]);
  });

  it("A suspended: B gets the not-found answer; N (no username) is not found to everyone", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    await getTestPrisma().profile.update({
      where: { userId: a.userId },
      data: { status: "suspended" },
    });
    const missing = await e4(b, missingName(w));
    const asB = await e4(b, w.names.a);
    expect([asB.status, asB.text]).toEqual([404, missing.text]);
    expect(await friendShowcase(b, w.names.a)).toBeNull();
    // N lost its username after B and A befriended it: its old name, and
    // every viewer, find nothing.
    // (A is suspended above, so N is checked from B, N's friend, and E.)
    for (const v of ["b", "e"] as const) {
      const r = await e4(w.accounts[v], w.names.n);
      const m = await e4(w.accounts[v], missingName(w));
      expect([v, r.status, r.text]).toEqual([v, 404, m.text]);
      expect(await friendShowcase(w.accounts[v], w.names.n)).toBeNull();
    }
  });

  it("a suspended viewer: friendShowcase is null, E4 is 403, and nothing is read (review N5)", async () => {
    const w = await showcaseWorld();
    const { a, s } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    jest.mocked(ownerReadScope).mockClear();
    expect(await friendShowcase(s, w.names.a)).toBeNull();
    expect(jest.mocked(ownerReadScope)).not.toHaveBeenCalled();
    const r = await e4(s, w.names.a);
    expect([r.status, r.body.error.code]).toEqual([403, "account_suspended"]);
  });

  it("malformed usernames: E4's status and body equal GET /people/{x}'s byte for byte", async () => {
    const w = await showcaseWorld();
    const { b } = w.accounts;
    await show(w.accounts.a, SHOWCASE_CATEGORIES);
    const canonical = await e4(b, w.names.a);
    expect(canonical.status).toBe(200);
    for (const raw of [
      `@${w.names.a}`,
      w.names.a.toUpperCase(),
      ` ${w.names.a} `,
      `${w.names.a}!`,
      "a b",
      "",
      "x".repeat(21),
      "ab",
      "../me",
      "%00",
      "a".repeat(5000),
    ]) {
      const s = await e4(b, raw);
      const p = await person(b, raw);
      expect([raw, s.status]).toEqual([raw, p.status]);
      if (s.status === 200) {
        // Normalized to A (the shipped `usernameParam` rules): the friend answer.
        expect([raw, s.text]).toEqual([raw, canonical.text]);
      } else {
        expect([raw, s.status, s.text]).toEqual([raw, 404, p.text]);
      }
    }
  });
});

describe("lifecycle (§14.1)", () => {
  it("a category off, unfriend, block, the block archived, a custom lift and the fifth best", async () => {
    const w = await showcaseWorld();
    const { a, b, z } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    expect(await friendShowcase(b, w.names.a)).toEqual(EXPECTED_ALL);

    // A category turned off → gone.
    await show(a, ["recent_bests", "current_block"]);
    expect(await friendShowcase(b, w.names.a)).toEqual({
      recentBests: EXPECTED_ALL.recentBests,
      currentBlock: EXPECTED_ALL.currentBlock,
    });
    await show(a, SHOWCASE_CATEGORIES);

    // The block archived → gone (written directly: an active block leaves
    // only by being replaced, which would make another block current).
    await getTestPrisma().mesocycle.update({
      where: { id: w.plan.meso.id },
      data: { status: "archived" },
    });
    const noBlock = await friendShowcase(b, w.names.a);
    expect(noBlock).toEqual({
      recentBests: EXPECTED_ALL.recentBests,
      workoutCount: EXPECTED_ALL.workoutCount,
    });

    // A custom lift's best never; the custom press beat its first
    // performance at T−20 and is still absent.
    expect(JSON.stringify(noBlock)).not.toContain(CUSTOM_NAME);

    // Unfriend → `{}` (for both directions of the ending).
    await endRelationship(b, w.names.a);
    expect(await friendShowcase(b, w.names.a)).toEqual({});
    // Block → not found for the blocked, `{}` for the blocker.
    await block(a, w.names.z);
    const asZ = await e4(z, w.names.a);
    const missing = await e4(z, missingName(w));
    expect([asZ.status, asZ.text]).toEqual([404, missing.text]);
    expect(await friendShowcase(a, w.names.z)).toEqual({});
  });

  it("at most four library bests: the fifth-newest never appears", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, ["recent_bests"]);
    // Four more library lifts, each first performed at T−30 and beaten on
    // one of T−9 … T−6, so with the bench and the chest press (T−10) six
    // library lifts hold a best in the window; the two oldest drop out.
    const p = getTestPrisma();
    const extra = [];
    for (const [i, name] of [
      "Alpha Row",
      "Beta Row",
      "Gamma Row",
      "Delta Row",
    ].entries()) {
      extra.push(
        await p.exercise.create({
          data: {
            name,
            primaryMuscle: "back",
            equipmentType: "barbell",
            isCustom: false,
            sourceId: `extra-${w.tag}-${i}`,
          },
        }),
      );
    }
    // Added to every weekday's session of the active block; past occurrences
    // are unaffected.
    for (const sessionId of Object.values(w.plan.sessions)) {
      for (const ex of extra) {
        await addSessionExercise(a, {
          sessionId,
          exerciseId: ex.id,
          plannedSets: "2",
          targetRepMin: "5",
          targetRepMax: "8",
        });
      }
    }
    const today = todayIso("UTC");
    const logDay = async (iso: string, loads: Record<string, number>) => {
      pinDateTo(noon(iso));
      try {
        const { loggedSessionId } = await startOrResumeWorkout(a, {
          sessionId: w.plan.sessions[isoWeekday(iso)],
          scheduledFor: iso,
          gymId: w.plan.gym.id,
        });
        const les = await p.loggedExercise.findMany({
          where: { loggedSessionId },
        });
        for (const le of les) {
          const weight = loads[le.exerciseId];
          if (weight === undefined) continue;
          await logSetAndReconcile(a, {
            loggedExerciseId: le.id,
            setNumber: 1,
            weightLbs: weight,
            reps: 5,
          });
        }
        await completeWorkoutAndReconcile(a, { loggedSessionId });
      } finally {
        resumeRunDay();
      }
    };
    await logDay(
      addDays(today, -30),
      Object.fromEntries(extra.map((ex) => [ex.id, 50])),
    );
    for (const [i, ex] of extra.entries()) {
      await logDay(addDays(today, -9 + i), { [ex.id]: 60 });
    }
    expect(await friendShowcase(b, w.names.a)).toEqual({
      // The four newest, in name order (RD-C-121); the bench and the chest
      // press (T−10) are the fifth and sixth newest.
      recentBests: [
        { exerciseName: "Alpha Row" },
        { exerciseName: "Beta Row" },
        { exerciseName: "Delta Row" },
        { exerciseName: "Gamma Row" },
      ],
    });
  });

  it("interleaved revoke (RD-C-59): the friendship removed after the facts read → `{}`", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    const real = jest.requireActual("@/lib/profile/showcase")
      .showcaseFacts as typeof showcaseFacts;
    jest.mocked(showcaseFacts).mockImplementationOnce(async (scope, cats) => {
      const facts = await real(scope, cats);
      await endRelationship(a, w.names.b);
      return facts;
    });
    expect(await friendShowcase(b, w.names.a)).toEqual({});
    // A category turned off in between narrows the same way (the
    // friendship is gone: re-befriend through the app first).
    await sendFriendRequest(b, w.names.a);
    await acceptFriendRequest(a, w.names.b);
    jest.mocked(showcaseFacts).mockImplementationOnce(async (scope, cats) => {
      const facts = await real(scope, cats);
      await show(a, ["workout_count"]);
      return facts;
    });
    expect(await friendShowcase(b, w.names.a)).toEqual({});
    // And a block in between.
    await show(a, SHOWCASE_CATEGORIES);
    jest.mocked(showcaseFacts).mockImplementationOnce(async (scope, cats) => {
      const facts = await real(scope, cats);
      await block(a, w.names.b);
      return facts;
    });
    expect(await friendShowcase(b, w.names.a)).toEqual({});
  });
});

describe("nothing is read when denied (RD-C-52)", () => {
  const TRAINING =
    /"(logged_sessions|logged_exercises|logged_sets|mesocycles|exercises)"/;

  it("query logging works: the friend path reads the training tables (positive control)", async () => {
    const w = await showcaseWorld();
    await show(w.accounts.a, SHOWCASE_CATEGORIES);
    mockQueries.length = 0;
    mockQueryParams.length = 0;
    expect(await friendShowcase(w.accounts.b, w.names.a)).toEqual(EXPECTED_ALL);
    expect(mockQueries.some((q) => TRAINING.test(q))).toBe(true);
    expect(jest.mocked(ownerReadScope)).toHaveBeenCalled();
  });

  it("every path answering null or `{}` before the facts reads no training table and builds no client", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    const probe = async (label: string, viewer: Account, username: string) => {
      mockQueries.length = 0;
      mockQueryParams.length = 0;
      jest.mocked(ownerReadScope).mockClear();
      jest.mocked(createAccountClient).mockClear();
      const out = await friendShowcase(viewer, username);
      expect([label, out === null || Object.keys(out).length === 0]).toEqual([
        label,
        true,
      ]);
      expect([label, mockQueries.filter((q) => TRAINING.test(q))]).toEqual([
        label,
        [],
      ]);
      expect([label, jest.mocked(ownerReadScope).mock.calls.length]).toEqual([
        label,
        0,
      ]);
      expect([
        label,
        jest.mocked(createAccountClient).mock.calls.length,
      ]).toEqual([label, 0]);
    };
    for (const v of ["c", "d", "e", "f", "g", "h", "x"] as const) {
      await probe(`viewer ${v}`, w.accounts[v], w.names.a);
    }
    await probe("self", a, w.names.a);
    await probe("missing", b, missingName(w));
    await probe("malformed", b, "a b");
    await probe("no username (N)", b, w.names.n);
    // All categories off: a failed grant.
    await show(a, []);
    await probe("all off", b, w.names.a);
    // A suspended.
    await show(a, SHOWCASE_CATEGORIES);
    await getTestPrisma().profile.update({
      where: { userId: a.userId },
      data: { status: "suspended" },
    });
    await probe("owner suspended", b, w.names.a);
  });
});

describe("Free/Pro sameness and the third account (§14.1)", () => {
  it("B's answer and A's E3 are byte-identical on Free, on Pro, and with the entitlement read failing", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    const read = async () => ({
      asB: (await e4(b, w.names.a)).text,
      mine: (await call(myShowcaseRoute as Handler, tokenFor(a.userId))).text,
    });
    const pro = await read();
    expect(JSON.parse(pro.asB)).toEqual(EXPECTED_ALL);
    expect(pro.mine).toBe(pro.asB);
    const free = async (acc: Account) =>
      getTestPrisma().entitlement.deleteMany({ where: { userId: acc.userId } });
    await free(a);
    expect(await read()).toEqual(pro);
    await free(b);
    expect(await read()).toEqual(pro);
    mockEntitlementDown = true;
    try {
      expect(await read()).toEqual(pro);
    } finally {
      mockEntitlementDown = false;
    }
  });

  it("Z's rows never appear in, or change, A's showcase; A's never reach Z's", async () => {
    const w = await showcaseWorld();
    const { a, b, z } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    const zBefore = await getTestPrisma().loggedSession.findMany({
      where: { userId: z.userId },
      orderBy: { id: "asc" },
    });
    const asB = await friendShowcase(b, w.names.a);
    expect(asB).toEqual(EXPECTED_ALL);
    expect(JSON.stringify(asB)).not.toContain("Incline");
    // Z's own showcase, as A (A is Z's friend): Z's facts only.
    expect(await friendShowcase(a, w.names.z)).toEqual({
      recentBests: [{ exerciseName: "Incline Bench Press" }],
      workoutCount: 2,
      currentBlock: { week: 3, weeks: 8 },
    });
    expect(
      await getTestPrisma().loggedSession.findMany({
        where: { userId: z.userId },
        orderBy: { id: "asc" },
      }),
    ).toEqual(zBefore);
  });

  it("a showcase read writes nothing of the owner's and no training row; only the actor's shipped activity stamp", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, SHOWCASE_CATEGORIES);
    // B's profile row is compared without its activity stamp: the mobile
    // pipeline's shipped `last_active_on` touch on the ACTOR's own row.
    const withoutStamp = (snap: Record<string, unknown[]>) => ({
      ...snap,
      profiles: snap.profiles.map((r) => {
        const row = { ...((r as { row: Record<string, unknown> }).row ?? {}) };
        delete row.last_active_on;
        delete row.updated_at;
        return row;
      }),
    });
    const aBefore = await snapshotAccount(a.userId);
    const bBefore = withoutStamp(await snapshotAccount(b.userId));
    mockQueries.length = 0;
    mockQueryParams.length = 0;
    await friendShowcase(b, w.names.a);
    await e4(b, w.names.a);
    await getMyShowcase(a);
    const writes = mockQueries
      .map((q, i) => ({ q, params: mockQueryParams[i] }))
      .filter(({ q }) => /^\s*(INSERT|UPDATE|DELETE)\b/i.test(q));
    // At most the one shipped stamp (once a day), on B's own profile only.
    expect(writes.length).toBeLessThanOrEqual(1);
    for (const { q, params } of writes) {
      expect(q).toMatch(
        /^UPDATE "public"\."profiles" SET "last_active_on" = \$1, "updated_at" = \$2 WHERE \("public"\."profiles"\."user_id" = \$3 /,
      );
      expect(params).toContain(b.userId);
      expect(params).not.toContain(a.userId);
    }
    // The owner's rows are untouched, every table; B's are, but the stamp.
    expect(await snapshotAccount(a.userId)).toEqual(aBefore);
    expect(withoutStamp(await snapshotAccount(b.userId))).toEqual(bBefore);
  });

  it("editing a set so a best is no longer new removes it (computed on read)", async () => {
    const w = await showcaseWorld();
    const { a, b } = w.accounts;
    await show(a, ["recent_bests"]);
    // The chest press's T−10 best (110×5) edited down to its first value.
    const sets = await getTestPrisma().loggedSet.findMany({
      where: {
        userId: a.userId,
        weightLbs: 110,
        loggedExercise: { exerciseId: w.lib.chestPress.id },
      },
    });
    expect(sets.length).toBeGreaterThan(0);
    for (const s of sets) {
      await editLoggedSetAndReconcile(a, {
        loggedSetId: s.id,
        weightLbs: 100,
        reps: 5,
      });
    }
    expect(await friendShowcase(b, w.names.a)).toEqual({
      recentBests: [{ exerciseName: "Barbell Bench Press" }],
    });
  });
});

afterEach(() => {
  releaseRunDay();
});

afterAll(async () => {
  await (
    appPrisma as unknown as { $disconnect: () => Promise<void> }
  ).$disconnect();
});
