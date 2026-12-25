import { randomUUID } from "node:crypto";
import type { Account } from "@/lib/data/account";
import {
  listCloneSources,
  listCloneSourcesPage,
  listMesocyclesForHome,
  listPlanLibraryPage,
  listRecentBlocks,
} from "@/lib/plan/queries";
import { listGoalHistory, listGoalHistoryPage } from "@/lib/goals/queries";
import { listShares, listSharesPage } from "@/lib/sharing/shares";
import {
  listBlockedPage,
  listFriends,
  listFriendsPage,
} from "@/lib/social/friends";
import { listInvitations, listInvitationsPage } from "@/lib/social/invitations";
import { listRecentFinishedWorkouts } from "@/lib/logging/workout-archive";
import { getProfileRecent } from "@/lib/profile/recent";
import { createGym } from "@/lib/gyms/gyms";
import { friendsSearchPattern } from "@/lib/data/social-access";
import type { Paged } from "@overload/shared/pagination/pager";
import { createTestAccount } from "./support/accounts";
import { getTestPrisma } from "./support/db";
import {
  createActiveTestMesocycle,
  createTestExercise,
  createTestMesocycle,
} from "./support/plan-factories";

/**
 * GainPeak 2.0 E5b (RD-E-70, RD-E-77 to RD-E-82): the paged reads on a real
 * database. For every collection: walking the pages gives exactly the
 * legacy read's rows in the legacy order (nothing missing, nothing twice),
 * the totals are right, a page past the end is the last page, an empty list
 * is one empty page, and nothing of another account appears. Rows are
 * inserted raw (test-only) to control order keys; every assertion is on
 * what the reads compute.
 */

const db = () => getTestPrisma();

/** Every page of a paged read, in order. */
async function walk<T>(
  read: (page: number) => Promise<Paged<T>>,
): Promise<{ pages: Paged<T>[]; items: T[] }> {
  const first = await read(1);
  const pages = [first];
  for (let p = 2; p <= first.totalPages; p++) pages.push(await read(p));
  return { pages, items: pages.flatMap((p) => p.items) };
}

const ids = <T extends { id: string }>(xs: T[]) => xs.map((x) => x.id);

// ---------------------------------------------------------------------------

describe("Plan Library, clone sources and You's blocks (RD-E-77, RD-E-78)", () => {
  let a: Account;
  let other: Account;
  let activeId: string;

  // The suite empties every table before each test (support/after-env).
  beforeEach(async () => {
    a = await createTestAccount();
    other = await createTestAccount();
    const active = await createActiveTestMesocycle({
      userId: a.userId,
      name: "Active Block",
    });
    activeId = active.id;
    // 13 drafts and 9 archived, with ties on updatedAt and startDate so the
    // id tiebreak decides, and one archived block that never started.
    const base = Date.UTC(2026, 10, 1);
    for (let i = 0; i < 13; i++) {
      await createTestMesocycle({
        userId: a.userId,
        name: `Draft ${i}`,
        status: "draft",
        startDate: null,
        updatedAt: new Date(base + Math.floor(i / 2) * 60_000),
      });
    }
    for (let i = 0; i < 9; i++) {
      await createTestMesocycle({
        userId: a.userId,
        name: `Archived ${i}`,
        status: "archived",
        startDate:
          i === 4 ? null : new Date(Date.UTC(2025, Math.floor(i / 2), 5)),
        updatedAt: new Date(base + i * 60_000),
      });
    }
    // Another account's blocks never appear.
    await createTestMesocycle({ userId: other.userId, name: "Not yours" });
  });

  it("drafts then archived as one list of 10 a page, in the legacy order, the active block on every page", async () => {
    const legacy = await listMesocyclesForHome(a);
    const pages: Awaited<ReturnType<typeof listPlanLibraryPage>>[] = [];
    for (let p = 1; p <= 3; p++) {
      pages.push(await listPlanLibraryPage(a, { page: p }));
    }
    expect(pages.map((p) => p.meta)).toEqual([
      { page: 1, pageSize: 10, total: 22, totalPages: 3 },
      { page: 2, pageSize: 10, total: 22, totalPages: 3 },
      { page: 3, pageSize: 10, total: 22, totalPages: 3 },
    ]);
    expect(pages.map((p) => [p.drafts.length, p.previous.length])).toEqual([
      [10, 0],
      [3, 7],
      [0, 2],
    ]);
    for (const p of pages) {
      expect(p.active?.id).toBe(activeId);
      expect([p.draftCount, p.archivedCount]).toEqual([13, 9]);
    }
    expect(pages.flatMap((p) => ids(p.drafts))).toEqual(ids(legacy.drafts));
    expect(pages.flatMap((p) => ids(p.previous))).toEqual(ids(legacy.previous));
    // The block that never started is last among the archived.
    expect(pages[2].previous.at(-1)!.startDate).toBeNull();
  });

  it("a page past the end is the last page; junk is page 1", async () => {
    const past = await listPlanLibraryPage(a, { page: 99 });
    expect(past.meta.page).toBe(3);
    expect(ids(past.previous)).toEqual(
      ids((await listPlanLibraryPage(a, { page: 3 })).previous),
    );
    expect((await listPlanLibraryPage(a, { page: null })).meta.page).toBe(1);
  });

  it("an account with nothing: one empty page, no active block", async () => {
    const empty = await createTestAccount();
    const page = await listPlanLibraryPage(empty, { page: 1 });
    expect(page.meta).toEqual({
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
    });
    expect([page.active, page.drafts, page.previous]).toEqual([null, [], []]);
  });

  it("You's blocks: the active one, then the most recently changed, three at most", async () => {
    const recent = await listRecentBlocks(a);
    expect(recent.total).toBe(23);
    expect(recent.blocks).toHaveLength(3);
    expect(recent.blocks[0].id).toBe(activeId);
    const rest = (
      await db().mesocycle.findMany({
        where: { userId: a.userId, status: { not: "active" } },
        orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        take: 2,
        select: { id: true },
      })
    ).map((m) => m.id);
    expect(ids(recent.blocks.slice(1))).toEqual(rest);
    // Another account sees none of these.
    const theirs = await listRecentBlocks(other);
    expect(theirs.total).toBe(1);
    expect(ids(theirs.blocks)).not.toContain(activeId);
  });

  it("clone sources page in the legacy order: the active block, then archived", async () => {
    const legacy = await listCloneSources(a);
    const { pages, items } = await walk((page) =>
      listCloneSourcesPage(a, { page }),
    );
    expect(pages[0].total).toBe(10);
    expect(pages).toHaveLength(1);
    expect(ids(items)).toEqual(ids(legacy));
    const small = await walk((page) =>
      listCloneSourcesPage(a, { page, pageSize: 3 }),
    );
    expect(small.pages.map((p) => p.items.length)).toEqual([3, 3, 3, 1]);
    expect(ids(small.items)).toEqual(ids(legacy));
  });
});

// ---------------------------------------------------------------------------

describe("Goal history (RD-E-77)", () => {
  it("10 a page, most recently archived first then id, as the legacy read; clamped; isolated", async () => {
    const a = await createTestAccount();
    const other = await createTestAccount();
    const ex = await createTestExercise({
      isCustom: false,
      sourceId: randomUUID(),
      name: `Squat ${randomUUID().slice(0, 6)}`,
    });
    const at = (i: number) =>
      new Date(Date.UTC(2026, 10, 1) + Math.floor(i / 3) * 3_600_000);
    await db().goal.createMany({
      data: Array.from({ length: 23 }, (_, i) => ({
        userId: a.userId,
        exerciseId: ex.id,
        targetWeightLbs: 100 + i,
        targetReps: 5,
        status: "archived" as const,
        archiveReason: "completed" as const,
        archivedAt: at(i),
      })),
    });
    // An active goal and another account's archived goal are not history.
    await db().goal.create({
      data: {
        userId: a.userId,
        exerciseId: ex.id,
        targetWeightLbs: 300,
        targetReps: 1,
      },
    });
    await db().goal.create({
      data: {
        userId: other.userId,
        exerciseId: ex.id,
        targetWeightLbs: 200,
        targetReps: 3,
        status: "archived",
        archiveReason: "completed",
        archivedAt: at(0),
      },
    });
    const legacy = await listGoalHistory(a);
    const { pages, items } = await walk((page) =>
      listGoalHistoryPage(a, { page }),
    );
    expect(pages.map((p) => p.items.length)).toEqual([10, 10, 3]);
    expect(pages[0].total).toBe(23);
    expect(items.map((g) => g.goalId)).toEqual(legacy.map((g) => g.goalId));
    expect(new Set(items.map((g) => g.goalId)).size).toBe(23);
    expect((await listGoalHistoryPage(a, { page: 50 })).page).toBe(3);
    const theirs = await listGoalHistoryPage(other, { page: 1 });
    expect(theirs.total).toBe(1);
    expect(
      theirs.items.some((g) => items.some((m) => m.goalId === g.goalId)),
    ).toBe(false);
    const empty = await listGoalHistoryPage(await createTestAccount(), {});
    expect([empty.total, empty.totalPages, empty.items]).toEqual([0, 1, []]);
  });
});

// ---------------------------------------------------------------------------

const CODE = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const shareCode = () =>
  Array.from(
    { length: 20 },
    () => CODE[Math.floor(Math.random() * CODE.length)],
  ).join("");

describe("Shared links (RD-E-77)", () => {
  it("20 a page, live links only, in the legacy order; isolated", async () => {
    const a = await createTestAccount();
    const other = await createTestAccount();
    const future = new Date(Date.now() + 7 * 86_400_000);
    const share = (userId: string, over: Record<string, unknown> = {}) => ({
      userId,
      kind: "template" as const,
      code: shareCode(),
      title: "Upper A",
      snapshot: {},
      expiresAt: future,
      ...over,
    });
    await db().workoutShare.createMany({
      data: [
        ...Array.from({ length: 25 }, (_, i) =>
          share(a.userId, { title: `Link ${i}` }),
        ),
        share(a.userId, { title: "Revoked", revokedAt: new Date() }),
        share(a.userId, {
          title: "Expired",
          expiresAt: new Date(Date.now() - 60_000),
        }),
        share(other.userId, { title: "Not yours" }),
      ],
    });
    const legacy = await listShares(a);
    const { pages, items } = await walk((page) => listSharesPage(a, { page }));
    expect(pages.map((p) => p.items.length)).toEqual([20, 5]);
    expect(pages[0].total).toBe(25);
    expect(ids(items)).toEqual(ids(legacy));
    expect(items.map((s) => s.title)).not.toEqual(
      expect.arrayContaining(["Revoked", "Expired", "Not yours"]),
    );
    expect((await listSharesPage(a, { page: 7 })).page).toBe(2);
  });
});

// ---------------------------------------------------------------------------

async function named(
  username: string,
  over: Record<string, unknown> = {},
): Promise<Account> {
  const acct = await createTestAccount();
  await db().profile.update({
    where: { userId: acct.userId },
    data: { username, ...over },
  });
  return acct;
}

async function befriend(
  me: Account,
  them: Account,
  status: "accepted" | "pending",
  requestedBy: string,
) {
  const [low, high] = [me.userId, them.userId].sort();
  await db().friendship.create({
    data: {
      userLow: low,
      userHigh: high,
      requestedBy,
      status,
      acceptedAt: status === "accepted" ? new Date() : null,
    },
  });
}

describe("Friends, requests, sent and blocked (RD-E-79)", () => {
  const tag = randomUUID().slice(0, 6);
  let a: Account;
  let stranger: Account;
  let friendsCount = 0;

  // The suite empties every table before each test (support/after-env).
  beforeEach(async () => {
    a = await named(`pg_a_${tag}`);
    // 23 friends (some with display names, some without), 2 requests to A,
    // 1 sent by A, 1 blocked by A, a suspended friend (never listed), and a
    // stranger with no relationship.
    for (let i = 0; i < 23; i++) {
      const f = await named(`pg_f${String(i).padStart(2, "0")}_${tag}`, {
        displayName: i % 3 === 0 ? `Zed ${i}` : null,
      });
      await befriend(a, f, "accepted", f.userId);
      friendsCount++;
    }
    for (const n of ["r1", "r2"]) {
      const r = await named(`pg_${n}_${tag}`);
      await befriend(a, r, "pending", r.userId);
    }
    const sent = await named(`pg_s1_${tag}`);
    await befriend(a, sent, "pending", a.userId);
    const blocked = await named(`pg_b1_${tag}`);
    await db().userBlock.create({
      data: { userId: a.userId, blockedUserId: blocked.userId },
    });
    const suspended = await named(`pg_x1_${tag}`, { status: "suspended" });
    await befriend(a, suspended, "accepted", a.userId);
    stranger = await named(`pg_z1_${tag}`);
  });

  it("each list pages 20 at a time in the legacy order, nothing missing or twice", async () => {
    const legacy = await listFriends(a);
    expect(legacy.friends).toHaveLength(friendsCount);
    const read = (key: "friendsPage" | "requestsPage" | "sentPage") =>
      walk(
        async (page) =>
          (await listFriendsPage(a, { [key]: page }))[
            key === "friendsPage"
              ? "friends"
              : key === "requestsPage"
                ? "incoming"
                : "outgoing"
          ],
      );
    const friends = await read("friendsPage");
    expect(friends.pages.map((p) => p.items.length)).toEqual([20, 3]);
    expect(friends.items.map((p) => p.username)).toEqual(
      legacy.friends.map((p) => p.username),
    );
    expect((await read("requestsPage")).items.map((p) => p.username)).toEqual(
      legacy.incoming.map((p) => p.username),
    );
    expect((await read("sentPage")).items.map((p) => p.username)).toEqual(
      legacy.outgoing.map((p) => p.username),
    );
    const page = await listFriendsPage(a, {});
    expect(page.blockedCount).toBe(1);
    expect(page.q).toBe("");
    // Clamped: a page past the end is the last page.
    expect((await listFriendsPage(a, { friendsPage: 9 })).friends.page).toBe(2);
  });

  it("search runs over every friend on the server, any case, an @ ignored; wildcards are literal", async () => {
    const byName = await listFriendsPage(a, { q: "ZED" });
    expect(byName.friends.total).toBe(8);
    expect(
      byName.friends.items.every((p) => p.displayName?.startsWith("Zed")),
    ).toBe(true);
    expect(byName.incoming.total + byName.outgoing.total).toBe(0);
    const handle = await listFriendsPage(a, { q: `@pg_f22_${tag}` });
    expect(handle.friends.items.map((p) => p.username)).toEqual([
      `pg_f22_${tag}`,
    ]);
    // `%` and `_` match themselves, never everything.
    expect((await listFriendsPage(a, { q: "%" })).friends.total).toBe(0);
    expect(friendsSearchPattern("a_b%c\\")).toBe("%a\\_b\\%c\\\\%");
    expect(friendsSearchPattern(" @jo ")).toBe("%jo%");
    expect(friendsSearchPattern("  @ ")).toBeNull();
    expect(friendsSearchPattern(null)).toBeNull();
    // A stranger, a suspended friend and a blocked account are never listed.
    const all = await listFriendsPage(a, { q: "pg_", pageSize: 50 });
    const names = [
      ...all.friends.items,
      ...all.incoming.items,
      ...all.outgoing.items,
    ].map((p) => p.username);
    expect(names).not.toContain(`pg_z1_${tag}`);
    expect(names).not.toContain(`pg_x1_${tag}`);
    expect(names).not.toContain(`pg_b1_${tag}`);
  });

  it("blocked accounts page 20 at a time; the stranger sees nothing of A's", async () => {
    const legacy = await listFriends(a);
    const blocked = await listBlockedPage(a, {});
    expect(blocked.items.map((p) => p.username)).toEqual(
      legacy.blocked.map((p) => p.username),
    );
    const theirs = await listFriendsPage(stranger, {});
    expect(
      [theirs.friends, theirs.incoming, theirs.outgoing].map((l) => l.total),
    ).toEqual([0, 0, 0]);
    expect(theirs.blockedCount).toBe(0);
    expect((await listBlockedPage(stranger, {})).total).toBe(0);
  });
});

// ---------------------------------------------------------------------------

describe("Shared with me and by me (RD-E-81)", () => {
  it("the SQL filter equals the legacy eligibility rule, pages 20 at a time, pending first", async () => {
    const tag = randomUUID().slice(0, 6);
    const me = await named(`pi_me_${tag}`, { incomingShares: "friends" });
    const friend = await named(`pi_fr_${tag}`);
    await befriend(me, friend, "accepted", friend.userId);
    const stranger = await named(`pi_st_${tag}`);
    const blocker = await named(`pi_bl_${tag}`);
    await befriend(me, blocker, "accepted", me.userId);
    await db().userBlock.create({
      data: { userId: blocker.userId, blockedUserId: me.userId },
    });
    const gone = await named(`pi_go_${tag}`);
    await befriend(me, gone, "accepted", me.userId);
    await db().profile.update({
      where: { userId: gone.userId },
      data: { status: "suspended" },
    });
    const nameless = await createTestAccount();
    const base = Date.UTC(2026, 10, 1);
    let n = 0;
    const invite = (
      from: Account,
      to: Account,
      status: "pending" | "accepted" | "declined" | "withdrawn" = "pending",
    ) => ({
      userId: from.userId,
      recipientId: to.userId,
      kind: "template" as const,
      title: `Invite ${n}`,
      snapshot: {},
      status,
      createdAt: new Date(base + n++ * 60_000),
      respondedAt: status === "pending" ? null : new Date(),
    });
    await db().shareInvitation.createMany({
      data: [
        // 22 pending from a friend (shown), 3 answered from a friend.
        ...Array.from({ length: 22 }, () => invite(friend, me)),
        invite(friend, me, "accepted"),
        invite(friend, me, "declined"),
        invite(friend, me, "accepted"),
        // Pending from a stranger: hidden (friends only); answered: shown.
        invite(stranger, me),
        invite(stranger, me, "accepted"),
        // Pending from someone who blocked me, or now suspended: hidden.
        invite(blocker, me),
        invite(gone, me),
        invite(gone, me, "declined"),
        // A sender with no username is never listed.
        invite(nameless, me, "accepted"),
        // My own sends: 21, to the friend.
        ...Array.from({ length: 21 }, () => invite(me, friend)),
      ],
    });
    const legacy = await listInvitations(me);
    const inAll = await listInvitationsPage(me, { pageSize: 50 });
    expect(ids(inAll.incoming.items)).toEqual(ids(legacy.incoming));
    expect(inAll.incoming.total).toBe(legacy.incoming.length);
    expect(inAll.incoming.total).toBe(22 + 3 + 1 + 1);
    expect(inAll.pendingIncoming).toBe(22);
    expect(ids(inAll.outgoing.items)).toEqual(ids(legacy.outgoing));
    // Pages of 20: pending first, newest first, then the answered ones.
    const incoming = await walk(
      async (page) =>
        (await listInvitationsPage(me, { incomingPage: page })).incoming,
    );
    expect(incoming.pages.map((p) => p.items.length)).toEqual([20, 7]);
    expect(ids(incoming.items)).toEqual(ids(legacy.incoming));
    expect(incoming.pages[0].items.every((i) => i.status === "pending")).toBe(
      true,
    );
    const outgoing = await walk(
      async (page) =>
        (await listInvitationsPage(me, { outgoingPage: page })).outgoing,
    );
    expect(outgoing.pages.map((p) => p.items.length)).toEqual([20, 1]);
    expect(ids(outgoing.items)).toEqual(ids(legacy.outgoing));
    // Clamped, and another account sees none of these.
    expect(
      (await listInvitationsPage(me, { incomingPage: 40 })).incoming.page,
    ).toBe(2);
    const theirs = await listInvitationsPage(stranger, {});
    expect(theirs.incoming.total).toBe(0);
    expect(theirs.outgoing.total).toBe(2);
  });
});

// ---------------------------------------------------------------------------

describe("You's recent finished workouts (RD-E-78)", () => {
  it("the four most recent finished workouts, newest day first then id; never an unfinished one or another account's", async () => {
    const a = await createTestAccount();
    const other = await createTestAccount();
    const day = (d: string) => new Date(`${d}T00:00:00.000Z`);
    const gymId = (await createGym(a, { name: "Downtown Gym" })).id;
    const otherGym = (await createGym(other, { name: "Elsewhere" })).id;
    const rows = [
      ["2026-12-01", "complete"],
      ["2026-12-03", "complete"],
      ["2026-12-03", "complete"],
      ["2026-12-05", "in_progress"],
      ["2026-11-20", "complete"],
      ["2026-11-02", "complete"],
      ["2026-12-04", "complete"],
    ] as const;
    const made = rows.map(([d, status]) => ({
      id: randomUUID(),
      userId: a.userId,
      kind: "wing_it" as const,
      gymId,
      performedOn: day(d),
      scheduledFor: day(d),
      status,
      completedAt: status === "complete" ? new Date(`${d}T18:00:00Z`) : null,
    }));
    await db().loggedSession.createMany({ data: made });
    await db().loggedSession.create({
      data: {
        userId: other.userId,
        kind: "wing_it",
        gymId: otherGym,
        performedOn: day("2026-12-09"),
        scheduledFor: day("2026-12-09"),
        status: "complete",
        completedAt: new Date("2026-12-09T18:00:00Z"),
      },
    });
    const recent = await listRecentFinishedWorkouts(a);
    const expected = made
      .filter((m) => m.status === "complete")
      .sort((x, y) =>
        x.performedOn.getTime() === y.performedOn.getTime()
          ? x.id < y.id
            ? 1
            : -1
          : y.performedOn.getTime() - x.performedOn.getTime(),
      )
      .slice(0, 4)
      .map((m) => m.id);
    expect(recent.map((w) => w.loggedSessionId)).toEqual(expected);
    expect(recent.every((w) => w.state === "complete")).toBe(true);
    // The API read: the same four, three blocks at most, today in the
    // account's zone.
    const dto = await getProfileRecent(a);
    expect(dto.workouts.map((w) => w.loggedSessionId)).toEqual(expected);
    expect([dto.blocks, dto.totalBlocks]).toEqual([[], 0]);
    expect(dto.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(await listRecentFinishedWorkouts(await createTestAccount())).toEqual(
      [],
    );
  });
});
