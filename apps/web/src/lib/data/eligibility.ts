import "server-only";
import type { EligibilityDto } from "@overload/shared/contracts/eligibility";
import {
  checkBirthDate,
  GUARDIAN_REQUIRED,
  PRIVACY_REQUIRED,
  TERMS_REQUIRED,
  type AgeClass,
} from "@overload/shared/accounts/age";
import {
  PRIVACY_VERSION,
  TERMS_VERSION,
} from "@overload/shared/legal/versions";
import type {
  AgeEligibilityValue,
  ClientKindValue,
} from "@overload/shared/enums";
import { todayIso } from "@overload/shared/plan/calendar";
import { DomainError } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import type { AccountClient, AccountTx } from "./account-db";
import {
  acceptedSet,
  CURRENT_ACCEPTANCES_SELECT,
  eligibilityState,
} from "@/lib/accounts/eligibility-gate";

/**
 * Age eligibility and legal acceptance (Launch readiness GAIN-376; spec §1–§3).
 *
 * THE ONLY WRITER of profiles.age_eligibility, age_determined_at,
 * guardian_permission_at and of legal_acceptances (guard test in
 * tests/unit/account-isolation-guards.test.ts). Everything runs on the acting
 * account's scoped client.
 *
 * The date of birth is a transient input: checked here, classified, and
 * dropped. It is never written to the database, a log line, an error, or a
 * response, and no error message contains it.
 */

export type EligibilityInput = {
  birthDate?: unknown;
  guardianPermission?: unknown;
  acceptTermsVersion?: unknown;
  acknowledgePrivacyVersion?: unknown;
};

export type EligibilityField =
  "birthDate" | "guardianPermission" | "terms" | "privacy";

export type CheckedEligibility =
  | {
      ok: true;
      /** The outcome to record now, or null when already determined. */
      ageClass: AgeClass | null;
      guardian: boolean;
    }
  | { ok: false; fieldErrors: Partial<Record<EligibilityField, string>> };

/**
 * Validates a submission against what the account already has. `determined`
 * is the stored outcome (null = not yet). A submitted date is ignored once an
 * outcome exists: it can never be changed by trying again (R-1 rules).
 */
export function checkEligibility(
  input: EligibilityInput,
  determined: AgeEligibilityValue | null,
  today: string,
  /** A minor's permission is already recorded (not asked again). */
  hasGuardianPermission = false,
): CheckedEligibility {
  const fieldErrors: Partial<Record<EligibilityField, string>> = {};
  let ageClass: AgeClass | null = null;
  if (determined === null) {
    const birth = checkBirthDate(input.birthDate, today);
    if (!birth.ok) fieldErrors.birthDate = birth.message;
    else ageClass = birth.ageClass;
  }
  const effective = ageClass ?? determined;
  const guardian = input.guardianPermission === true;
  if (effective === "minor" && !guardian && !hasGuardianPermission) {
    fieldErrors.guardianPermission = GUARDIAN_REQUIRED;
  }
  // An under-13 outcome is recorded without acceptances (nothing to accept).
  if (ageClass !== "under_13") {
    if (input.acceptTermsVersion !== TERMS_VERSION) {
      fieldErrors.terms = TERMS_REQUIRED;
    }
    if (input.acknowledgePrivacyVersion !== PRIVACY_VERSION) {
      fieldErrors.privacy = PRIVACY_REQUIRED;
    }
  }
  if (ageClass === "under_13") return { ok: true, ageClass, guardian: false };
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
  return { ok: true, ageClass, guardian };
}

type Db = AccountClient | AccountTx;

/**
 * Writes a checked submission (spec §3 step 4): the outcome only while none is
 * stored, then the acceptances. Idempotent: a replay changes nothing. Runs in
 * the caller's transaction (signup) or the caller's client.
 */
export async function recordEligibility(
  db: Db,
  userId: string,
  checked: { ageClass: AgeClass | null; guardian: boolean },
  client: ClientKindValue,
  now: Date = new Date(),
): Promise<void> {
  if (checked.ageClass !== null) {
    await db.profile.updateMany({
      where: { userId, ageEligibility: null },
      data: {
        ageEligibility: checked.ageClass,
        ageDeterminedAt: now,
        guardianPermissionAt:
          checked.ageClass === "minor" && checked.guardian ? now : null,
      },
    });
  }
  if (checked.ageClass === "under_13") return;
  await db.legalAcceptance.createMany({
    data: [
      {
        userId,
        document: "terms",
        version: TERMS_VERSION,
        client,
        acceptedAt: now,
      },
      {
        userId,
        document: "privacy",
        version: PRIVACY_VERSION,
        client,
        acceptedAt: now,
      },
    ],
    skipDuplicates: true,
  });
}

/** The account's eligibility right now (its own row only). */
export async function readEligibility(
  account: Account,
): Promise<EligibilityDto> {
  const row = await account.db.profile.findUnique({
    where: { userId: account.userId },
    select: {
      ageEligibility: true,
      guardianPermissionAt: true,
      legalAcceptances: CURRENT_ACCEPTANCES_SELECT,
    },
  });
  return eligibilityState({
    ageEligibility: row?.ageEligibility ?? null,
    guardianPermissionAt: row?.guardianPermissionAt ?? null,
    accepted: acceptedSet(row?.legalAcceptances ?? []),
  });
}

/**
 * An existing account completes its age check and acceptance (the web
 * /eligibility page and `POST /me/eligibility`). Field problems throw a
 * validation_error with the fields in `details` (never the date). Returns the
 * new state, which is "under_13" when that is the recorded outcome.
 */
export async function submitEligibility(
  account: Account,
  input: EligibilityInput,
  client: ClientKindValue,
): Promise<EligibilityDto> {
  return account.db.$transaction(async (tx) => {
    // Two concurrent first submissions: recordEligibility's conditional
    // update lets exactly one decide; the other's date is ignored.
    const row = await tx.profile.findUnique({
      where: { userId: account.userId },
      select: { ageEligibility: true, guardianPermissionAt: true },
    });
    const checked = checkEligibility(
      input,
      row?.ageEligibility ?? null,
      todayIso(account.timeZone),
      row?.guardianPermissionAt != null,
    );
    if (!checked.ok) {
      const details: Record<string, string> = {};
      for (const [k, v] of Object.entries(checked.fieldErrors)) {
        if (v) details[k] = v;
      }
      throw new DomainError(
        "validation_error",
        Object.values(details)[0] ?? "Check the highlighted fields.",
        details,
      );
    }
    await recordEligibility(tx, account.userId, checked, client);
    const after = await tx.profile.findUnique({
      where: { userId: account.userId },
      select: {
        ageEligibility: true,
        guardianPermissionAt: true,
        legalAcceptances: CURRENT_ACCEPTANCES_SELECT,
      },
    });
    return eligibilityState({
      ageEligibility: after?.ageEligibility ?? null,
      guardianPermissionAt: after?.guardianPermissionAt ?? null,
      accepted: acceptedSet(after?.legalAcceptances ?? []),
    });
  });
}
