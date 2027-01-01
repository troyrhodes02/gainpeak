/**
 * The owner's named under-13 deletion (Launch readiness GAIN-383): ONE
 * confirmed under-13 account is deleted through the deletion module and
 * audited with ids only; every other account, including one that was its
 * friend, keeps its data; and everything that is not a confirmed under-13
 * account, with the dry run's determination time, is refused with nothing
 * deleted.
 */
import type { Account } from "@/lib/data/account";
import {
  deleteUnder13Account,
  inspectUnder13Account,
  Under13DeletionRefused,
} from "@/lib/data/admin/under13-deletion";
import { adminActorFor } from "@/lib/data/admin/identity";
import { submitEligibility } from "@/lib/data/eligibility";
import {
  PRIVACY_VERSION,
  TERMS_VERSION,
} from "@overload/shared/legal/versions";
import { createTestAccount } from "./support/accounts";
import { getTestPrisma } from "./support/db";
import { activePlan, library } from "./isolation/fixtures";

const ADMIN_ID = "a0000000-0000-4000-8000-00000000ad83";
const saved = process.env.OVERLOAD_ADMIN_USER_IDS;
beforeAll(() => {
  process.env.OVERLOAD_ADMIN_USER_IDS = ADMIN_ID;
});
afterAll(() => {
  process.env.OVERLOAD_ADMIN_USER_IDS = saved;
});

const db = () => getTestPrisma();
const actor = () => adminActorFor(ADMIN_ID, "UTC");
const year = new Date().getUTCFullYear();

async function withAge(account: Account, birthYearsAgo: number) {
  await submitEligibility(
    account,
    {
      birthDate: `${year - birthYearsAgo}-06-01`,
      acceptTermsVersion: TERMS_VERSION,
      acknowledgePrivacyVersion: PRIVACY_VERSION,
      guardianPermission: birthYearsAgo < 18 ? true : undefined,
    },
    "web",
  );
  return account;
}

async function determinedAt(account: Account): Promise<string> {
  const p = await db().profile.findUniqueOrThrow({
    where: { userId: account.userId },
    select: { ageDeterminedAt: true },
  });
  return p.ageDeterminedAt!.toISOString();
}

async function ownedRows(userId: string) {
  const [profiles, blocks, gyms, exercises, sessions] = await Promise.all([
    db().profile.count({ where: { userId } }),
    db().mesocycle.count({ where: { userId } }),
    db().gym.count({ where: { userId } }),
    db().exercise.count({ where: { userId } }),
    db().session.count({ where: { userId } }),
  ]);
  return { profiles, blocks, gyms, exercises, sessions };
}

const deps = () => {
  const removed: string[] = [];
  return {
    removed,
    deps: {
      deleteAuthUser: async (id: string) => {
        removed.push(id);
        return "deleted" as const;
      },
      billing: { cancelAllSubscriptions: null },
    },
  };
};

let kid: Account;
let friend: Account;

beforeEach(async () => {
  await createTestAccount("UTC", ADMIN_ID);
  const lib = await library();
  kid = await createTestAccount();
  friend = await createTestAccount();
  await activePlan(kid, lib, "Kid");
  await activePlan(friend, lib, "Friend");
  const [low, high] = [kid.userId, friend.userId].sort();
  await db().friendship.create({
    data: {
      userLow: low,
      userHigh: high,
      requestedBy: friend.userId,
      status: "accepted",
      acceptedAt: new Date(),
    },
  });
});

it("deletes one confirmed under-13 account through the deletion module, audited with ids only", async () => {
  await withAge(kid, 10);
  const friendBefore = await ownedRows(friend.userId);

  const dry = await inspectUnder13Account(actor(), kid);
  expect(dry.determinedAt).toBe(await determinedAt(kid));
  expect(dry.inventory.mesocycles).toBe(1);
  // The dry run changed nothing.
  expect((await ownedRows(kid.userId)).blocks).toBe(1);
  expect(await db().adminAuditEntry.count()).toBe(0);

  const { removed, deps: d } = deps();
  const result = await deleteUnder13Account(actor(), kid, dry.determinedAt, d);
  expect(result.audited).toBe(true);
  expect(result.identityRemoved).toBe(true);
  expect(removed).toEqual([kid.userId]);

  expect(await ownedRows(kid.userId)).toEqual({
    profiles: 0,
    blocks: 0,
    gyms: 0,
    exercises: 0,
    sessions: 0,
  });
  expect(
    await db().legalAcceptance.count({ where: { userId: kid.userId } }),
  ).toBe(0);
  // The friend keeps everything it owns; only the relationship naming the
  // deleted account is gone (the deletion module's social step).
  expect(await ownedRows(friend.userId)).toEqual(friendBefore);
  expect(await db().friendship.count()).toBe(0);

  const audit = await db().adminAuditEntry.findMany();
  expect(audit).toHaveLength(1);
  expect(audit[0]).toMatchObject({
    actorUserId: ADMIN_ID,
    kind: "account_deleted_under_13",
    targetUserId: kid.userId,
    feedbackId: null,
    detail: null,
  });
});

it.each([
  ["an adult", 30],
  ["a minor (13 to 17)", 15],
])(
  "refuses %s with nothing deleted and nothing audited",
  async (_label, age) => {
    await withAge(kid, age);
    await expect(inspectUnder13Account(actor(), kid)).rejects.toMatchObject({
      reason: "not_under_13",
    });
    const { removed, deps: d } = deps();
    await expect(
      deleteUnder13Account(actor(), kid, await determinedAt(kid), d),
    ).rejects.toBeInstanceOf(Under13DeletionRefused);
    expect(removed).toEqual([]);
    expect((await ownedRows(kid.userId)).profiles).toBe(1);
    expect((await ownedRows(kid.userId)).blocks).toBe(1);
    expect(await db().adminAuditEntry.count()).toBe(0);
  },
);

it("refuses an account whose age check was never answered", async () => {
  const { removed, deps: d } = deps();
  await expect(
    deleteUnder13Account(actor(), kid, new Date().toISOString(), d),
  ).rejects.toMatchObject({ reason: "not_under_13" });
  expect(removed).toEqual([]);
  expect((await ownedRows(kid.userId)).blocks).toBe(1);
});

it("refuses a determination time that isn't the dry run's (a redone check, or a different account)", async () => {
  await withAge(kid, 10);
  const { removed, deps: d } = deps();
  await expect(
    deleteUnder13Account(actor(), kid, "2020-01-01T00:00:00.000Z", d),
  ).rejects.toMatchObject({ reason: "determination_mismatch" });
  expect(removed).toEqual([]);
  expect((await ownedRows(kid.userId)).profiles).toBe(1);
});

it("refuses a non-admin actor and an admin target", async () => {
  await withAge(kid, 10);
  const forged = Object.freeze({ userId: friend.userId, timeZone: "UTC" });
  const { removed, deps: d } = deps();
  await expect(
    deleteUnder13Account(forged, kid, await determinedAt(kid), d),
  ).rejects.toThrow("Not an admin.");
  await expect(inspectUnder13Account(forged, kid)).rejects.toThrow(
    "Not an admin.",
  );

  // Even an under-13 outcome on an allowlisted account is refused.
  process.env.OVERLOAD_ADMIN_USER_IDS = `${ADMIN_ID},${kid.userId}`;
  try {
    await expect(
      deleteUnder13Account(actor(), kid, await determinedAt(kid), d),
    ).rejects.toMatchObject({ reason: "admin_account" });
  } finally {
    process.env.OVERLOAD_ADMIN_USER_IDS = ADMIN_ID;
  }
  expect(removed).toEqual([]);
  expect((await ownedRows(kid.userId)).profiles).toBe(1);
  expect(await db().adminAuditEntry.count()).toBe(0);
});
