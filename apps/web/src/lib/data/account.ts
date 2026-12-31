import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { currentUser, getAuthUser } from "@/lib/auth";
import { isUniqueViolation } from "@/lib/actions/result";
import {
  asUsernameConflict,
  UsernameTakenError,
} from "@/lib/accounts/username-taken";
import {
  isValidTimeZone,
  toIsoDate,
  todayIso,
} from "@overload/shared/plan/calendar";
import type { WeightUnit } from "@overload/shared/units/weight-unit";
import { preferenceView, type WeightView } from "@overload/shared/units/view";
import { initialReleaseSeen } from "@/lib/release-notes/seen";
import type { EligibilityDto } from "@overload/shared/contracts/eligibility";
import {
  acceptedSet,
  CURRENT_ACCEPTANCES_SELECT,
  eligibilityState,
  enforcementMode,
  gateDecision,
} from "@/lib/accounts/eligibility-gate";
import { recordEligibility } from "@/lib/data/eligibility";
import type { AgeClass } from "@overload/shared/accounts/age";
import type { ClientKindValue } from "@overload/shared/enums";
import { addDays, TRIAL_DURATION_DAYS } from "@/lib/billing/config";
import {
  createAccountClient,
  type AccountClient,
  type AccountTx,
} from "./account-db";

/**
 * The acting account (Multi-User Foundation, spec §11). Feature code reaches
 * owned data ONLY through `account.db`, and gets an Account ONLY from
 * requireAccount(), which derives it from the authenticated auth session on
 * the server — never from a request parameter, form field, or URL segment.
 */
export type Account = {
  readonly userId: string;
  /** The account's stored IANA timezone: the only authority for "today". */
  readonly timeZone: string;
  /**
   * Weight Units (A4c §11.1): the account's display and entry unit, read with
   * the timezone so no extra query is needed. A view preference only: never
   * used to interpret a number a client sends (a typed weight carries its
   * own unit).
   */
  readonly weightUnit: WeightUnit;
  /**
   * Weight Units (A4c §11.2, §11.3; GainPeak RD-E-97): how THIS request's
   * reads print and carry weights. The web sets the account's preference
   * with the unit fields (resolveAccountState); the mobile pipeline sets the
   * preference only when the app sends `X-Overload-Weight-Units: 1`.
   * Absent means the legacy view (pounds, no unit field), which is what an
   * installed app that has never heard of kilograms reads. Read it through
   * `weightViewOf` (src/lib/units/view.ts). Display only: never used to
   * interpret a number a client sends.
   */
  readonly weightView?: WeightView;
  readonly db: AccountClient;
};

/**
 * The zone a profile gets when an authenticated account is first used without
 * one (a hand-provisioned verification account; Accounts captures the browser
 * zone at signup). The production account's profile is created by the
 * ownership backfill with its real zone (spec R17).
 */
export const DEFAULT_PROFILE_TIME_ZONE = "UTC";

/** Whether an account may use Overload (Admin Center & Feedback). */
export type AccountStatus = "active" | "suspended";

type ResolvedAccount = {
  account: Account;
  status: AccountStatus;
  /** Launch readiness (GAIN-376): age check and legal acceptance state. */
  eligibility: EligibilityDto;
  /** "YYYY-MM-DD", or null before the account's first tracked request. */
  lastActiveOn: string | null;
};

const PROFILE_STATE = {
  timeZone: true,
  weightUnit: true,
  status: true,
  lastActiveOn: true,
  ageEligibility: true,
  guardianPermissionAt: true,
  legalAcceptances: CURRENT_ACCEPTANCES_SELECT,
} as const;

function eligibilityOf(profile: {
  ageEligibility: AgeClass | null;
  guardianPermissionAt: Date | null;
  legalAcceptances?: { document: "terms" | "privacy"; version: string }[];
}): EligibilityDto {
  return eligibilityState({
    ageEligibility: profile.ageEligibility,
    guardianPermissionAt: profile.guardianPermissionAt,
    accepted: acceptedSet(profile.legalAcceptances ?? []),
  });
}

/** A `@db.Date` value as "YYYY-MM-DD" (Prisma maps it to UTC midnight). */
function isoDate(value: Date | null): string | null {
  return value ? toIsoDate(value) : null;
}

/**
 * Builds the Account for an authenticated user id, creating the profile if
 * it does not exist yet, plus the access state requireAccount() enforces.
 * Only requireAccount() calls this with a session id; a static guard keeps it
 * out of application code.
 */
export async function resolveAccountState(
  userId: string,
): Promise<ResolvedAccount> {
  const db = createAccountClient(userId);
  let profile = await db.profile.findUnique({
    where: { userId },
    select: PROFILE_STATE,
  });
  if (!profile) {
    try {
      profile = await db.profile.create({
        data: { userId, timeZone: DEFAULT_PROFILE_TIME_ZONE },
        select: PROFILE_STATE,
      });
    } catch (error) {
      // Two first requests raced; the other one created it.
      if (!isUniqueViolation(error)) throw error;
      profile = await db.profile.findUniqueOrThrow({
        where: { userId },
        select: PROFILE_STATE,
      });
    }
  }
  return {
    account: {
      userId,
      timeZone: isValidTimeZone(profile.timeZone)
        ? profile.timeZone
        : DEFAULT_PROFILE_TIME_ZONE,
      weightUnit: profile.weightUnit,
      // The web always reads the account's own unit (A4c §11.2).
      weightView: preferenceView(profile.weightUnit),
      db,
    },
    status: profile.status,
    eligibility: eligibilityOf(profile),
    lastActiveOn: isoDate(profile.lastActiveOn),
  };
}

/**
 * Like resolveAccountState, but NEVER creates a profile: null when the user id
 * has none (Pitch 21c spec §7.3, RD-1). The mobile API resolves accounts only
 * through this, so a token that still verifies in the moment between an
 * account's deletion transaction and the removal of its auth identity can
 * never bring an orphan profile back. Every real account has a profile from
 * signup (establishProfile). A static guard keeps it inside src/lib/data.
 */
export async function resolveExistingAccountState(
  userId: string,
): Promise<ResolvedAccount | null> {
  const db = createAccountClient(userId);
  const profile = await db.profile.findUnique({
    where: { userId },
    select: PROFILE_STATE,
  });
  if (!profile) return null;
  return {
    account: {
      userId,
      timeZone: isValidTimeZone(profile.timeZone)
        ? profile.timeZone
        : DEFAULT_PROFILE_TIME_ZONE,
      weightUnit: profile.weightUnit,
      db,
    },
    status: profile.status,
    eligibility: eligibilityOf(profile),
    lastActiveOn: isoDate(profile.lastActiveOn),
  };
}

/**
 * The Account alone (operator-style callers that enforce nothing else). It
 * reads the legacy weight view (pounds, no unit field; GainPeak RD-E-97):
 * only a request's own resolution (requireAccount on the web, the mobile
 * pipeline with the units header) chooses a unit-aware view.
 */
export async function resolveAccount(userId: string): Promise<Account> {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { weightView, ...account } = (await resolveAccountState(userId))
    .account;
  return account;
}

/**
 * Records today as the account's last-active date (Admin Center & Feedback,
 * spec section 7; R4): a calendar date in the account's own timezone, written
 * at most once a day. The condition makes the write a no-op once today is
 * stored, so concurrent first requests of a day cannot move it twice. Best
 * effort: a failure is logged by error name only and never blocks the
 * request — it costs a metric, not the lifter's access.
 */
export async function touchLastActive(
  account: Account,
  lastActiveOn: string | null,
): Promise<void> {
  const today = accountToday(account);
  if (lastActiveOn !== null && lastActiveOn >= today) return;
  const day = new Date(`${today}T00:00:00.000Z`);
  try {
    await account.db.profile.updateMany({
      where: {
        userId: account.userId,
        OR: [{ lastActiveOn: null }, { lastActiveOn: { lt: day } }],
      },
      data: { lastActiveOn: day },
    });
  } catch (error) {
    console.error(
      "last-active: could not record today",
      error instanceof Error ? error.name : "unknown",
    );
  }
}

/**
 * Writes a brand-new account's profile at signup (Accounts spec R9): names,
 * username, and the browser's timezone. `user` is the user the auth service
 * itself returned from signing in, in the same server request — never client
 * input. If a lazy profile raced in (a concurrent first request), it is
 * completed, not duplicated. Only the signup module calls this (guard tests).
 *
 * Throws UsernameTakenError when the username was taken in the meantime (the
 * unique index decides; see isUsernameAvailable).
 *
 * Last, a brand-new account is made due its onboarding tour (Onboarding Tour
 * spec R6). Best effort and never thrown: a failure only means the tour won't
 * open by itself (Settings still replays it), and signup must not undo a
 * complete account over it.
 *
 * Then it starts caught up on the release notes: the newest existing entry is
 * already seen, so there is no backlog (What's New spec R10). Best effort and
 * never thrown for the same reason; the account floor still keeps older
 * entries from showing if this write fails (R12).
 */
export async function establishProfile(
  user: { id: string },
  input: {
    firstName: string;
    lastName: string;
    username: string;
    timeZone: string;
  },
  /** Item 2a: false when this person already had a trial (dedupe on). */
  opts: {
    grantTrial?: boolean;
    /**
     * Launch readiness (GAIN-376): the checked age outcome and acceptances
     * from the signup form. Written right after the profile and THROWN on
     * failure, so signup compensates instead of leaving an account without
     * its record. Never a date of birth.
     */
    eligibility?: {
      ageClass: AgeClass;
      guardian: boolean;
      client: ClientKindValue;
    };
  } = {},
): Promise<void> {
  const db = createAccountClient(user.id);
  const timeZone = isValidTimeZone(input.timeZone)
    ? input.timeZone
    : DEFAULT_PROFILE_TIME_ZONE;
  const data = {
    firstName: input.firstName,
    lastName: input.lastName,
    username: input.username,
    timeZone,
  };
  let created = false;
  try {
    await db.profile.create({ data: { userId: user.id, ...data } });
    created = true;
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    // Either this account's profile already exists (a lazy profile raced in)
    // or another account holds the username. Only the first is completable.
    const own = await db.profile.findUnique({ where: { userId: user.id } });
    if (!own) throw new UsernameTakenError();
  }
  if (!created) {
    try {
      await db.profile.updateMany({ where: { userId: user.id }, data });
    } catch (error) {
      throw asUsernameConflict(error);
    }
  }
  if (opts.eligibility) {
    const { client, ...checked } = opts.eligibility;
    await db.$transaction((tx) =>
      recordEligibility(tx, user.id, checked, client),
    );
  }
  try {
    // Due: never offered, no outcome. skipDuplicates keeps it idempotent.
    await db.tourProgress.createMany({
      data: [{ userId: user.id }],
      skipDuplicates: true,
    });
  } catch (error) {
    console.error(
      "signup: could not make the new account due its tour",
      error instanceof Error ? error.name : "unknown",
    );
  }
  try {
    // Caught up: the newest existing entry is already seen. skipDuplicates
    // keeps it idempotent; no entries yet means no row.
    const start = initialReleaseSeen();
    if (start) {
      await db.releaseSeen.createMany({
        data: [{ userId: user.id, ...start }],
        skipDuplicates: true,
      });
    }
  } catch (error) {
    console.error(
      "signup: could not start the new account's release notes",
      error instanceof Error ? error.name : "unknown",
    );
  }
  // One trial per person (signup hardening 2a): a repeat account for the
  // same person starts on Free. Default true, so every caller is unchanged.
  if (opts.grantTrial === false) return;
  try {
    // Plans, Billing & Promo Codes: every new account begins a 14-day card-free
    // Pro trial. Expiry is pure date math on read (no job). skipDuplicates +
    // the partial unique index (one trial per account) keep it idempotent.
    const now = new Date();
    await db.entitlement.createMany({
      data: [
        {
          userId: user.id,
          source: "trial",
          plan: "pro",
          startedAt: now,
          endsAt: addDays(now, TRIAL_DURATION_DAYS),
        },
      ],
      skipDuplicates: true,
    });
  } catch (error) {
    console.error(
      "signup: could not start the new account's Pro trial",
      error instanceof Error ? error.name : "unknown",
    );
  }
}

/**
 * The acting account for this request, or a redirect to /login. Memoized per
 * request (React cache), so a page and its children share one resolution.
 */
export const requireAccount = cache(async (): Promise<Account> => {
  const user = await currentUser();
  const { account, status, eligibility, lastActiveOn } =
    await resolveAccountState(user.id);
  // Suspension (Admin Center & Feedback, spec section 7): checked on EVERY
  // authenticated request — every page renders under a layout that calls
  // this and every server action calls it first — so a session that signed
  // in before the suspension is refused on its very next request. Nothing is
  // recorded for a suspended request.
  if (status === "suspended") redirect("/suspended");
  // Launch readiness (GAIN-376, spec §4): the age check and acceptance gate,
  // on the same every-request path. An account recorded as under 13 is
  // restricted in every mode; an incomplete one only while enforcement is on.
  const decision = gateDecision({
    state: eligibility.state,
    mode: enforcementMode(),
    client: "web",
  });
  if (decision === "age_ineligible") redirect("/eligibility/unavailable");
  if (decision !== "allow") redirect("/eligibility");
  await touchLastActive(account, lastActiveOn);
  return account;
});

/**
 * The acting account for the /eligibility pages only (GAIN-376): like
 * requireAccount, suspension still redirects, but the eligibility gate does
 * not run (these pages ARE the gate). A static guard pins its callers.
 */
export const requireAccountForEligibility = cache(
  async (): Promise<{ account: Account; eligibility: EligibilityDto }> => {
    const user = await currentUser();
    const { account, status, eligibility } = await resolveAccountState(user.id);
    if (status === "suspended") redirect("/suspended");
    return { account, eligibility };
  },
);

/**
 * The acting account for the two DATA-RIGHTS surfaces only — downloading the
 * account's export (/settings/export) and deleting the account (the
 * delete-account action and its page) — which a SUSPENDED account may still
 * use (OVE-125 / audit F-A7): suspension stops someone using Overload, never
 * taking their data with them or removing it.
 *
 * Identical to requireAccount() except that a suspended account is returned
 * instead of redirected, and nothing is recorded for it (last-active stays as
 * it was, like every other suspended request). requireAccount() itself is
 * unchanged and still refuses suspension everywhere else. A static guard
 * (tests/unit/account-isolation-guards.test.ts) pins the callers of this
 * function to exactly those surfaces.
 */
export const requireAccountForDataRights = cache(
  async (): Promise<{ account: Account; suspended: boolean }> => {
    const user = await currentUser();
    const { account, status, lastActiveOn } = await resolveAccountState(
      user.id,
    );
    const suspended = status === "suspended";
    if (!suspended) await touchLastActive(account, lastActiveOn);
    return { account, suspended };
  },
);

/**
 * Where the signed-in visitor stands (the /suspended page): signed out, an
 * account that may use Overload, or a suspended one. From the auth session
 * only; never creates a profile.
 */
export async function getAccessState(): Promise<"signed_out" | AccountStatus> {
  const user = await getAuthUser();
  if (!user) return "signed_out";
  const profile = await createAccountClient(user.id).profile.findUnique({
    where: { userId: user.id },
    select: { status: true },
  });
  return profile?.status ?? "active";
}

/** Run in the caller's (scoped) transaction, or open one on the account. */
export function inAccountTx<T>(
  account: Account,
  tx: AccountTx | undefined,
  run: (t: AccountTx) => Promise<T>,
): Promise<T> {
  return tx ? run(tx) : account.db.$transaction(run);
}

/** Today's calendar date ("YYYY-MM-DD") in the account's stored timezone. */
export function accountToday(account: Account): string {
  return todayIso(account.timeZone);
}
