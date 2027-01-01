import "server-only";
import type { AccountStatus } from "@prisma/client";
import { isUuid } from "@/lib/actions/result";
import type { Account } from "@/lib/data/account";
import { adminDb, inAdminTx } from "./db";
import { recordAudit } from "./audit";
import { assertAdmin, isAdminUserId, type AdminActor } from "./identity";
import {
  accountInventory,
  deleteAccount,
  type AccountDeletionDeps,
  type AccountDeletionResult,
  type AccountInventoryDto,
} from "@/lib/accounts/deletion";
import {
  Under13DeletionRefused,
  decideUnder13Deletion,
  type Under13Facts,
} from "@/lib/accounts/under13-rules";

export {
  Under13DeletionRefused,
  decideUnder13Deletion,
  UNDER_13_REFUSAL_TEXT,
  type Under13Facts,
  type Under13Refusal,
} from "@/lib/accounts/under13-rules";

/**
 * THE OWNER'S NAMED UNDER-13 DELETION (Launch readiness GAIN-383; runbook §3).
 *
 * An account whose age check recorded "under 13" is restricted everywhere and
 * never deleted automatically. This module lets the owner, from the operator
 * tool only (scripts/operator/under13-deletion/cli.ts — a guard test pins the
 * importers), delete ONE explicitly named such account. It is not a second
 * deletion implementation: the rows, Storage objects, auth identity and
 * billing are handled by deleteAccount() in ./deletion.ts exactly as a
 * self-deletion is, through the account-scoped client.
 *
 * Its own rules, all checked before anything is deleted:
 *  - the actor is on the admin allowlist (re-checked here);
 *  - the target is not an admin (never the owner's own account);
 *  - the target's stored outcome is exactly `under_13`, and its determination
 *    time equals the one the operator copied from the dry run — so a cleared
 *    and redone age check, or a different account, is refused;
 *  - no bulk form exists: one account id per call.
 *
 * Then one audit entry (ids and the kind only — no name, no email), written
 * immediately after the deletion module's transaction commits. It cannot share
 * that transaction (the scoped client refuses the un-owned audit table), so
 * a failure to write it is reported to the operator, never swallowed.
 */

async function readFacts(userId: string): Promise<Under13Facts | null> {
  if (!isUuid(userId)) return null;
  return adminDb().profile.findUnique({
    where: { userId },
    select: { ageEligibility: true, ageDeterminedAt: true, status: true },
  });
}

export type Under13Inspection = {
  userId: string;
  status: AccountStatus;
  determinedAt: string;
  inventory: AccountInventoryDto;
};

/** The dry run: refuses exactly as the deletion would, and changes nothing. */
export async function inspectUnder13Account(
  actor: AdminActor,
  account: Account,
): Promise<Under13Inspection> {
  assertAdmin(actor);
  const facts = await readFacts(account.userId);
  const decision = decideUnder13Deletion(account.userId, facts, {
    isAdminTarget: isAdminUserId(account.userId),
  });
  if (!decision.ok) throw new Under13DeletionRefused(decision.reason);
  return {
    userId: account.userId,
    status: facts!.status,
    determinedAt: decision.determinedAt,
    inventory: await accountInventory(account),
  };
}

export type Under13DeletionResult = AccountDeletionResult & {
  audited: boolean;
};

/**
 * Deletes ONE confirmed under-13 account through the deletion module, then
 * records the audit entry. Throws Under13DeletionRefused (nothing deleted)
 * when any rule fails, and whatever deleteAccount throws before it deletes.
 */
export async function deleteUnder13Account(
  actor: AdminActor,
  account: Account,
  expectedDeterminedAt: string,
  deps: AccountDeletionDeps,
): Promise<Under13DeletionResult> {
  assertAdmin(actor);
  const decision = decideUnder13Deletion(
    account.userId,
    await readFacts(account.userId),
    { isAdminTarget: isAdminUserId(account.userId), expectedDeterminedAt },
  );
  if (!decision.ok) throw new Under13DeletionRefused(decision.reason);

  const result = await deleteAccount(account, deps);

  let audited = false;
  try {
    await inAdminTx((tx) =>
      recordAudit(tx, actor, {
        action: "account_deleted_under_13",
        targetUserId: account.userId,
      }),
    );
    audited = true;
  } catch (error) {
    console.error(
      "under-13 deletion: the account was deleted but the audit entry failed",
      error instanceof Error ? error.name : "unknown",
    );
  }
  return { ...result, audited };
}
