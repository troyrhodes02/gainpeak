import { randomUUID } from "node:crypto";
import { establishProfile, type Account } from "@/lib/data/account";
import { accountFor } from "@/lib/data/operator";
import { readEligibility, submitEligibility } from "@/lib/data/eligibility";
import { DomainError } from "@/lib/actions/result";
import {
  PRIVACY_VERSION,
  TERMS_VERSION,
} from "@overload/shared/legal/versions";
import { getTestPrisma } from "../support/db";

/**
 * Launch readiness (GAIN-376; migration a0): age eligibility and legal
 * acceptance. Proves: no backfill (a new or existing account is undetermined,
 * never eligible); the one writer records an OUTCOME, never a date of birth;
 * an outcome can't be changed by trying again; one account's records are
 * invisible to and unchanged by another; the table is append-only and the
 * CHECKs hold.
 */

let a: Account;
let b: Account;
const ACCEPT = {
  acceptTermsVersion: TERMS_VERSION,
  acknowledgePrivacyVersion: PRIVACY_VERSION,
};

async function newAccount(): Promise<Account> {
  const id = randomUUID();
  await establishProfile(
    { id },
    {
      firstName: "Alex",
      lastName: "Kim",
      username: `e_${id.slice(0, 8)}`,
      timeZone: "America/Chicago",
    },
  );
  return accountFor(id);
}

/** Everything stored for an account's age check, as one JSON string. */
async function stored(userId: string): Promise<string> {
  const rows = await getTestPrisma().$queryRawUnsafe<unknown[]>(
    `SELECT to_jsonb(p) AS p,
       (SELECT coalesce(jsonb_agg(to_jsonb(l)), '[]'::jsonb) FROM "legal_acceptances" l WHERE l.user_id = p.user_id) AS l
     FROM "profiles" p WHERE p.user_id = $1::uuid`,
    userId,
  );
  return JSON.stringify(rows);
}

beforeEach(async () => {
  a = await newAccount();
  b = await newAccount();
});

it("an account without a check is undetermined, never eligible (no backfill)", async () => {
  const state = await readEligibility(a);
  expect(state.state).toBe("required");
  expect(state.needs).toEqual(["age", "terms", "privacy"]);
});

it("records the outcome and both acceptances, never the date of birth", async () => {
  const state = await submitEligibility(
    a,
    { birthDate: "1990-05-05", ...ACCEPT },
    "web",
  );
  expect(state).toMatchObject({ state: "complete", needs: [] });
  const all = await stored(a.userId);
  expect(all).toContain('"age_eligibility":"adult"');
  expect(all).not.toMatch(/1990/);
  expect(all).not.toMatch(/05-05/);
  const rows = await a.db.legalAcceptance.findMany();
  expect(rows.map((r) => [r.document, r.version, r.client]).sort()).toEqual(
    [
      ["privacy", PRIVACY_VERSION, "web"],
      ["terms", TERMS_VERSION, "web"],
    ].sort(),
  );
});

it("replaying the same submission changes nothing", async () => {
  await submitEligibility(a, { birthDate: "1990-05-05", ...ACCEPT }, "web");
  const before = await stored(a.userId);
  await submitEligibility(a, { ...ACCEPT }, "ios");
  expect(await stored(a.userId)).toBe(before);
});

it("an under-13 outcome is recorded without acceptances and can't be changed", async () => {
  const thisYear = new Date().getUTCFullYear();
  const state = await submitEligibility(
    a,
    { birthDate: `${thisYear - 8}-01-01`, ...ACCEPT },
    "web",
  );
  expect(state.state).toBe("under_13");
  expect(await a.db.legalAcceptance.count()).toBe(0);
  // Trying again with an adult date: still under 13.
  const again = await submitEligibility(
    a,
    { birthDate: "1980-01-01", ...ACCEPT },
    "web",
  );
  expect(again.state).toBe("under_13");
});

it("a minor needs the guardian line; without it nothing is written", async () => {
  const thisYear = new Date().getUTCFullYear();
  const minor = `${thisYear - 15}-01-01`;
  const before = await stored(a.userId);
  await expect(
    submitEligibility(a, { birthDate: minor, ...ACCEPT }, "ios"),
  ).rejects.toMatchObject({ code: "validation_error" });
  expect(await stored(a.userId)).toBe(before);
  const ok = await submitEligibility(
    a,
    { birthDate: minor, guardianPermission: true, ...ACCEPT },
    "ios",
  );
  expect(ok.state).toBe("complete");
  const p = await a.db.profile.findUnique({ where: { userId: a.userId } });
  expect(p?.ageEligibility).toBe("minor");
  expect(p?.guardianPermissionAt).toBeInstanceOf(Date);
});

it("refuses an invalid date without echoing it, and wrong versions", async () => {
  for (const bad of ["2031-01-01", "1899-12-31", "2001-02-30", "05/05/1990"]) {
    const error = await submitEligibility(
      a,
      { birthDate: bad, ...ACCEPT },
      "web",
    ).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(DomainError);
    expect(JSON.stringify((error as DomainError).details)).not.toContain(bad);
  }
  await expect(
    submitEligibility(
      a,
      {
        birthDate: "1990-05-05",
        acceptTermsVersion: "2000-01-01",
        acknowledgePrivacyVersion: PRIVACY_VERSION,
      },
      "web",
    ),
  ).rejects.toMatchObject({
    code: "validation_error",
    details: { terms: expect.any(String) },
  });
  expect((await readEligibility(a)).state).toBe("required");
});

it("one account's records are invisible to and unchanged by another", async () => {
  await submitEligibility(a, { birthDate: "1990-05-05", ...ACCEPT }, "web");
  const before = await stored(a.userId);
  expect(await b.db.legalAcceptance.findMany()).toEqual([]);
  await submitEligibility(b, { birthDate: "1985-03-03", ...ACCEPT }, "ios");
  expect(await stored(a.userId)).toBe(before);
  expect((await readEligibility(b)).state).toBe("complete");
});

it("the database keeps acceptances append-only and the outcome consistent", async () => {
  await submitEligibility(a, { birthDate: "1990-05-05", ...ACCEPT }, "web");
  const db = getTestPrisma();
  await expect(
    db.$executeRawUnsafe(
      `UPDATE "legal_acceptances" SET "version" = '2000-01-01' WHERE "user_id" = $1::uuid`,
      a.userId,
    ),
  ).rejects.toThrow(/append-only/);
  // A minor must carry a guardian time; nobody else may.
  await expect(
    db.$executeRawUnsafe(
      `UPDATE "profiles" SET "age_eligibility" = 'minor' WHERE "user_id" = $1::uuid`,
      a.userId,
    ),
  ).rejects.toThrow(/profiles_guardian_permission_check/);
  await expect(
    db.$executeRawUnsafe(
      `UPDATE "profiles" SET "age_determined_at" = NULL WHERE "user_id" = $1::uuid`,
      a.userId,
    ),
  ).rejects.toThrow(/profiles_age_determined_pair_check/);
});
