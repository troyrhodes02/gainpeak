/**
 * Overload 2.0 C — the visibility settings are the acting account's own
 * (spec §14.5; RD-C-20, RD-C-43, RD-C-60; CLAUDE.md testing priority 1).
 *
 *  - E2 (`PUT /me/visibility/{category}`) sets one column of the bearer's
 *    own row; another account's never moves; a username, id or `userId` in
 *    the body is ignored; a repeat PUT is the same state;
 *    `privacy_chosen_at` never changes on a visibility write;
 *  - `public`, `""`, a number, an array, a missing field → 400; an unknown
 *    segment → 404;
 *  - `PATCH /me/social` as an old (1.0.0 (2)) build sends it, plus stray
 *    visibility keys, never moves a visibility column;
 *  - the web action takes the account from the auth session only;
 *  - export carries the three columns under `profile`; deletion leaves no
 *    row; `profiles` keeps deny-all RLS.
 *
 * Route handlers are called directly with real Requests against the
 * throwaway test database; only Supabase Auth's token check is replaced.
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
/** The web action's session: whichever account the test signs in. */
let mockSessionAccount: unknown = null;
jest.mock("@/lib/data/account", () => ({
  ...jest.requireActual("@/lib/data/account"),
  requireAccount: async () => {
    if (!mockSessionAccount) throw new Error("NEXT_REDIRECT /login");
    return mockSessionAccount;
  },
}));
jest.mock("next/cache", () => ({ revalidatePath: () => {} }));

import type { Account } from "@/lib/data/account";
import { buildAccountExport } from "@/lib/accounts/export";
import { deleteAccount } from "@/lib/accounts/deletion";
import { setVisibilityAction } from "@/app/(app)/settings/privacy/actions";
import { GET as myVisibilityRoute } from "@/app/api/mobile/v1/me/visibility/route";
import { PUT as putVisibilityRoute } from "@/app/api/mobile/v1/me/visibility/[category]/route";
import { PATCH as meSocialPatch } from "@/app/api/mobile/v1/me/social/route";
import { VISIBILITY_COPY } from "@overload/shared/profile/visibility-copy";
import { createTestAccount } from "../support/accounts";
import { getTestPrisma } from "../support/db";
import { snapshotAccount } from "./support";

type Handler = (
  request: Request,
  route: { params: Promise<never> },
) => Promise<Response>;

const tokenFor = (userId: string) => `t.${userId}.s`;

async function call(
  handler: Handler,
  account: Account,
  opts: { method?: string; params?: object; body?: string } = {},
) {
  const headers = new Headers({
    "x-overload-app-version": "9.0.0",
    authorization: `Bearer ${tokenFor(account.userId)}`,
  });
  if (opts.body !== undefined) headers.set("content-type", "application/json");
  const res = await handler(
    new Request("http://localhost/api/mobile/v1/x", {
      method: opts.method ?? "GET",
      headers,
      body: opts.body,
    }),
    { params: Promise.resolve(opts.params ?? {}) } as {
      params: Promise<never>;
    },
  );
  const text = await res.text();
  return { status: res.status, text, body: text ? JSON.parse(text) : null };
}

const put = (account: Account, category: string, body: unknown) =>
  call(putVisibilityRoute as Handler, account, {
    method: "PUT",
    params: { category },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

const columns = async (account: Account) =>
  getTestPrisma().profile.findUniqueOrThrow({
    where: { userId: account.userId },
    select: {
      recentBestsVisibility: true,
      workoutCountVisibility: true,
      currentBlockVisibility: true,
      privacyChosenAt: true,
    },
  });

const ALL_ONLY_ME = {
  recentBests: "only_me",
  workoutCount: "only_me",
  currentBlock: "only_me",
};

afterEach(() => {
  mockSessionAccount = null;
});

describe("E1/E2: the bearer's own settings", () => {
  it("a new account reads Only me in all three", async () => {
    const a = await createTestAccount();
    const r = await call(myVisibilityRoute as Handler, a);
    expect([r.status, r.body]).toEqual([200, ALL_ONLY_ME]);
  });

  it("sets one column of the bearer's row; another account's never moves; body ids are ignored", async () => {
    const a = await createTestAccount();
    const b = await createTestAccount();
    await getTestPrisma().profile.update({
      where: { userId: a.userId },
      data: {
        username: "aa_owner",
        privacyChosenAt: new Date("2026-11-29T10:00:00Z"),
      },
    });
    const aBefore = await snapshotAccount(a.userId);
    const r = await put(b, "workout-count", {
      visibility: "friends",
      userId: a.userId,
      username: "aa_owner",
      id: a.userId,
      recentBests: "friends",
    });
    expect([r.status, r.body]).toEqual([
      200,
      { ...ALL_ONLY_ME, workoutCount: "friends" },
    ]);
    expect(r.text).not.toContain(a.userId);
    expect(await snapshotAccount(a.userId)).toEqual(aBefore);
    expect(await columns(b)).toEqual({
      recentBestsVisibility: "only_me",
      workoutCountVisibility: "friends",
      currentBlockVisibility: "only_me",
      privacyChosenAt: null,
    });
  });

  it("each segment writes its own column; a repeat PUT is the same state; privacy_chosen_at never moves", async () => {
    const a = await createTestAccount();
    const chosen = new Date("2026-11-29T10:00:00Z");
    await getTestPrisma().profile.update({
      where: { userId: a.userId },
      data: { privacyChosenAt: chosen },
    });
    const first = await put(a, "recent-bests", { visibility: "friends" });
    const again = await put(a, "recent-bests", { visibility: "friends" });
    expect(again.body).toEqual(first.body);
    await put(a, "current-block", { visibility: "friends" });
    await put(a, "workout-count", { visibility: "friends" });
    await put(a, "workout-count", { visibility: "only_me" });
    expect(await columns(a)).toEqual({
      recentBestsVisibility: "friends",
      workoutCountVisibility: "only_me",
      currentBlockVisibility: "friends",
      privacyChosenAt: chosen,
    });
    const read = await call(myVisibilityRoute as Handler, a);
    expect(read.body).toEqual({
      recentBests: "friends",
      workoutCount: "only_me",
      currentBlock: "friends",
    });
  });

  it("refuses anything but the two values (400) and an unknown segment (404), writing nothing", async () => {
    const a = await createTestAccount();
    const before = await columns(a);
    for (const visibility of [
      "public",
      "",
      1,
      ["friends"],
      null,
      "Friends",
      "only me",
    ]) {
      const r = await put(a, "recent-bests", { visibility });
      expect([
        visibility,
        r.status,
        r.body.error.code,
        r.body.error.message,
      ]).toEqual([
        visibility,
        400,
        "validation_error",
        VISIBILITY_COPY.invalidVisibility,
      ]);
    }
    const missing = await put(a, "recent-bests", {});
    expect(missing.status).toBe(400);
    for (const segment of [
      "recent_bests",
      "recentBests",
      "name",
      "block-name",
      "weights",
      "__proto__",
      "constructor",
      "",
    ]) {
      const r = await put(a, segment, { visibility: "friends" });
      expect([segment, r.status, r.body.error.code]).toEqual([
        segment,
        404,
        "not_found",
      ]);
    }
    // A body that is not one small JSON object.
    for (const body of [
      "[]",
      "not json",
      JSON.stringify({ visibility: "friends", pad: "x".repeat(400) }),
    ]) {
      const r = await put(a, "recent-bests", body);
      expect([body.slice(0, 10), r.status >= 400 && r.status < 500]).toEqual([
        body.slice(0, 10),
        true,
      ]);
    }
    expect(await columns(a)).toEqual(before);
  });
});

describe("old builds (RD-C-43)", () => {
  it("PATCH /me/social with a 1.0.0 (2) body plus stray visibility keys never moves a visibility column", async () => {
    const a = await createTestAccount();
    await put(a, "current-block", { visibility: "friends" });
    const before = await columns(a);
    const r = await call(meSocialPatch as Handler, a, {
      method: "PATCH",
      body: JSON.stringify({
        displayName: "Old Build",
        bio: "Hi.",
        discoverable: true,
        incomingShares: "friends",
        recentBestsVisibility: "friends",
        workoutCountVisibility: "friends",
        currentBlockVisibility: "only_me",
        recentBests: "friends",
        visibility: "friends",
      }),
    });
    expect(r.status).toBe(200);
    expect(Object.keys(r.body).sort()).toEqual([
      "bio",
      "discoverable",
      "displayName",
      "incomingShares",
      "username",
    ]);
    const after = await columns(a);
    expect({
      recentBestsVisibility: after.recentBestsVisibility,
      workoutCountVisibility: after.workoutCountVisibility,
      currentBlockVisibility: after.currentBlockVisibility,
    }).toEqual({
      recentBestsVisibility: before.recentBestsVisibility,
      workoutCountVisibility: before.workoutCountVisibility,
      currentBlockVisibility: before.currentBlockVisibility,
    });
  });
});

describe("the web action (§8.7)", () => {
  it("writes the signed-in account's own column only, and refuses with no auth session", async () => {
    const a = await createTestAccount();
    const b = await createTestAccount();
    const bBefore = await snapshotAccount(b.userId);
    await expect(
      setVisibilityAction("recent_bests", "friends"),
    ).rejects.toThrow(/NEXT_REDIRECT/);
    mockSessionAccount = a;
    const ok = await setVisibilityAction("recent_bests", "friends");
    expect(ok.ok).toBe(true);
    expect((await columns(a)).recentBestsVisibility).toBe("friends");
    expect(await snapshotAccount(b.userId)).toEqual(bBefore);
    for (const [category, visibility] of [
      ["block_name", "friends"],
      ["recent-bests", "friends"],
      ["workout_count", "public"],
      ["workout_count", ""],
    ] as const) {
      const r = await setVisibilityAction(category, visibility);
      expect([category, visibility, r.ok]).toEqual([
        category,
        visibility,
        false,
      ]);
    }
    expect((await columns(a)).workoutCountVisibility).toBe("only_me");
  });
});

describe("export, deletion and RLS (§6.4)", () => {
  it("the export carries the three columns under profile, and no showcase", async () => {
    const a = await createTestAccount();
    await put(a, "workout-count", { visibility: "friends" });
    const exported = await buildAccountExport(a);
    expect(exported.profile).toMatchObject({
      recentBestsVisibility: "only_me",
      workoutCountVisibility: "friends",
      currentBlockVisibility: "only_me",
    });
    expect(Object.keys(exported)).not.toContain("showcase");
  });

  it("deleting the account leaves no profile row, and another account's settings stay", async () => {
    const a = await createTestAccount();
    const b = await createTestAccount();
    await put(a, "recent-bests", { visibility: "friends" });
    await put(b, "recent-bests", { visibility: "friends" });
    const bBefore = await columns(b);
    await deleteAccount(a, { deleteAuthUser: async () => "deleted" });
    expect(
      await getTestPrisma().profile.findUnique({ where: { userId: a.userId } }),
    ).toBeNull();
    expect(await columns(b)).toEqual(bBefore);
  });

  it("profiles keeps row-level security on with no policy", async () => {
    const [rls] = await getTestPrisma().$queryRaw<
      { relrowsecurity: boolean }[]
    >`
      SELECT relrowsecurity FROM pg_class WHERE relname = 'profiles'`;
    expect(rls.relrowsecurity).toBe(true);
    const policies = await getTestPrisma().$queryRaw<unknown[]>`
      SELECT 1 FROM pg_policies WHERE tablename = 'profiles'`;
    expect(policies).toEqual([]);
  });
});
