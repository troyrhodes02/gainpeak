import { randomUUID } from "node:crypto";
import { submitReport } from "@/lib/data/content-reports";
import {
  clearReportedProfileField,
  getReport,
  listReports,
  resolveReport,
  revokeReportedShare,
} from "@/lib/data/admin/reports";
import {
  clearAgeDetermination,
  listUnder13,
} from "@/lib/data/admin/eligibility";
import { adminActorFor } from "@/lib/data/admin/identity";
import { readShareByCode } from "@/lib/data/workout-share-access";
import { submitEligibility } from "@/lib/data/eligibility";
import { shareWorkout } from "@/lib/sharing/shares";
import { block } from "@/lib/social/friends";
import { updateMySocial } from "@/lib/social/profiles";
import type { Account } from "@/lib/data/account";
import {
  PRIVACY_VERSION,
  TERMS_VERSION,
} from "@overload/shared/legal/versions";
import { getTestPrisma } from "./support/db";
import { createTestAccount } from "./support/accounts";
import { activePlan, library } from "./isolation/fixtures";

/**
 * Launch readiness (GAIN-377; migration a1): reports, the share-link block
 * and suspension fix, the published-words filter, and the owner's audited
 * actions. Proves a report reveals nothing the reporter couldn't see, copies
 * only published words, can't be read by lifters, and that every owner
 * action is audited and idempotent.
 */

const ADMIN_ID = "a0000000-0000-4000-8000-00000000ad77";
const saved = process.env.OVERLOAD_ADMIN_USER_IDS;
beforeAll(() => {
  process.env.OVERLOAD_ADMIN_USER_IDS = ADMIN_ID;
});
afterAll(() => {
  process.env.OVERLOAD_ADMIN_USER_IDS = saved;
});
const raw = () => getTestPrisma();
const actor = () => adminActorFor(ADMIN_ID, "UTC");

let a: Account; // reported
let b: Account; // reporter
let code: string;

async function named(acct: Account, username: string) {
  await raw().profile.update({
    where: { userId: acct.userId },
    data: {
      username,
      firstName: username,
      lastName: "Test",
      discoverable: true,
      displayName: "Alex Lifts",
      bio: "Squats on Sundays",
    },
  });
}

beforeEach(async () => {
  await createTestAccount("UTC", ADMIN_ID);
  a = await createTestAccount();
  b = await createTestAccount();
  const s = randomUUID().slice(0, 6);
  await named(a, `alex_${s}`);
  await named(b, `bea_${s}`);
  const lib = await library();
  const plan = await activePlan(a, lib, "Alpha");
  code = (
    await shareWorkout(a, { kind: "template", sessionId: plan.session.id })
  ).code;
});

const usernameOf = async (acct: Account) =>
  (await raw().profile.findUnique({ where: { userId: acct.userId } }))!
    .username!;

it("reports a visible profile, copying only its published words", async () => {
  const username = await usernameOf(a);
  await submitReport(b, {
    target: "profile",
    ref: username,
    reason: "harassment",
    note: "  rude  ",
  });
  const rows = await raw().contentReport.findMany();
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({
    reporterUserId: b.userId,
    reportedUserId: a.userId,
    targetRef: username,
    note: "rude",
    status: "open",
  });
  expect(rows[0].snapshot).toEqual({
    username,
    displayName: "Alex Lifts",
    bio: "Squats on Sundays",
  });
  // The same open report again: same answer, nothing new.
  await submitReport(b, { target: "profile", ref: username, reason: "spam" });
  expect(await raw().contentReport.count()).toBe(1);
});

it("a share link report copies names only, never training values", async () => {
  await submitReport(b, { target: "share_link", ref: code, reason: "spam" });
  const [row] = await raw().contentReport.findMany();
  expect(row.reportedUserId).toBe(a.userId);
  const json = JSON.stringify(row.snapshot);
  expect(json).toContain("title");
  expect(json).not.toMatch(/weight|reps|rir|e1rm/i);
});

it("what the reporter can't see is the same not-found, and nothing is stored", async () => {
  for (const input of [
    { target: "profile", ref: "nobody_here_x" },
    { target: "profile", ref: await usernameOf(b) }, // self
    { target: "share_link", ref: "ZZZZ-ZZZZ" },
    { target: "invitation", ref: randomUUID() },
  ]) {
    await expect(
      submitReport(b, { ...input, reason: "other" }),
    ).rejects.toMatchObject({ code: "not_found" });
  }
  // Blocked by the owner: the share reads as missing, and can't be reported.
  await block(a, await usernameOf(b));
  expect(await readShareByCode(b, code)).toBeNull();
  await expect(
    submitReport(b, { target: "share_link", ref: code, reason: "spam" }),
  ).rejects.toMatchObject({ code: "not_found" });
  expect(await raw().contentReport.count()).toBe(0);
});

it("a suspended owner's share link reads as missing; the owner still sees their own", async () => {
  expect(await readShareByCode(b, code)).not.toBeNull();
  await raw().profile.update({
    where: { userId: a.userId },
    data: { status: "suspended" },
  });
  expect(await readShareByCode(b, code)).toBeNull();
  expect(await readShareByCode(a, code)).toMatchObject({ isOwn: true });
});

it("refuses a bad reason or note, and lifters can't read reports", async () => {
  const ref = await usernameOf(a);
  await expect(
    submitReport(b, { target: "profile", ref, reason: "nope" }),
  ).rejects.toMatchObject({ code: "validation_error" });
  await expect(
    submitReport(b, {
      target: "profile",
      ref,
      reason: "spam",
      note: "x".repeat(501),
    }),
  ).rejects.toMatchObject({ code: "validation_error" });
  await submitReport(b, { target: "profile", ref, reason: "spam" });
  expect(
    () => (b.db as unknown as { contentReport: unknown }).contentReport,
  ).toBeDefined();
  await expect(
    (
      b.db as unknown as { contentReport: { findMany: () => Promise<unknown> } }
    ).contentReport.findMany(),
  ).rejects.toThrow();
});

it("the owner's actions are audited, and a repeat changes nothing", async () => {
  await submitReport(b, { target: "share_link", ref: code, reason: "spam" });
  const ref = await usernameOf(a);
  await submitReport(b, { target: "profile", ref, reason: "harassment" });
  const { rows, openCount } = await listReports(actor(), "open");
  expect(openCount).toBe(2);
  const share = rows.find((r) => r.targetKind === "share_link")!;
  const profile = rows.find((r) => r.targetKind === "profile")!;

  expect(await revokeReportedShare(actor(), share.id)).toEqual({
    changed: true,
  });
  expect(await revokeReportedShare(actor(), share.id)).toEqual({
    changed: false,
  });
  expect(await readShareByCode(b, code)).toMatchObject({ live: false });

  expect(await clearReportedProfileField(actor(), profile.id, "bio")).toEqual({
    changed: true,
  });
  expect(await clearReportedProfileField(actor(), profile.id, "bio")).toEqual({
    changed: false,
  });
  const p = await raw().profile.findUnique({ where: { userId: a.userId } });
  expect(p?.bio).toBeNull();
  expect(p?.displayName).toBe("Alex Lifts");

  await expect(
    resolveReport(actor(), profile.id, "upheld", " "),
  ).rejects.toMatchObject({
    code: "validation_error",
  });
  expect(
    await resolveReport(actor(), profile.id, "upheld", "Bio cleared."),
  ).toEqual({ changed: true });
  expect(
    await resolveReport(actor(), profile.id, "dismissed", "again"),
  ).toEqual({ changed: false });
  expect((await getReport(actor(), profile.id))?.status).toBe("upheld");

  const kinds = (
    await raw().adminAuditEntry.findMany({ where: { targetUserId: a.userId } })
  )
    .map((e) => e.kind)
    .sort();
  expect(kinds).toEqual(
    ["profile_bio_cleared", "report_resolved", "share_revoked_by_admin"].sort(),
  );
  // Resolved, the reporter can report the same thing again.
  await submitReport(b, { target: "profile", ref, reason: "spam" });
  expect(await raw().contentReport.count({ where: { status: "open" } })).toBe(
    2,
  );
});

it("a non-admin can't reach the queue or its actions", async () => {
  // An id outside the allowlist can't become an actor at all, and a forged
  // actor object is refused by every function.
  expect(() => adminActorFor(b.userId, "UTC")).toThrow();
  const forged = Object.freeze({ userId: b.userId, timeZone: "UTC" });
  await expect(listReports(forged, "open")).rejects.toThrow();
  await expect(clearAgeDetermination(forged, a.userId)).rejects.toThrow();
});

it("filters published words: display name, bio, and share names", async () => {
  await expect(
    updateMySocial(b, { displayName: "Sieg Heil" }),
  ).rejects.toMatchObject({
    code: "validation_error",
    details: { displayName: expect.any(String) },
  });
  await expect(
    updateMySocial(b, { bio: "lifting and onlyfans" }),
  ).rejects.toMatchObject({
    code: "validation_error",
  });
  expect(
    (await updateMySocial(b, { bio: "Essex strength, Scunthorpe" })).bio,
  ).toBe("Essex strength, Scunthorpe");
});

it("the owner sees under-13 outcomes and can clear one, audited", async () => {
  const year = new Date().getUTCFullYear();
  await submitEligibility(
    b,
    {
      birthDate: `${year - 9}-06-01`,
      acceptTermsVersion: TERMS_VERSION,
      acknowledgePrivacyVersion: PRIVACY_VERSION,
    },
    "web",
  );
  expect((await listUnder13(actor())).map((u) => u.id)).toContain(b.userId);
  expect(await clearAgeDetermination(actor(), b.userId)).toEqual({
    changed: true,
  });
  expect(await clearAgeDetermination(actor(), b.userId)).toEqual({
    changed: false,
  });
  expect((await listUnder13(actor())).map((u) => u.id)).not.toContain(b.userId);
  expect(
    await raw().adminAuditEntry.count({
      where: { targetUserId: b.userId, kind: "age_determination_cleared" },
    }),
  ).toBe(1);
});
