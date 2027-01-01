import type { AccountStatus, AgeEligibility } from "@prisma/client";
import { isUuid } from "@/lib/actions/result";

/**
 * The pure rules of the owner's named under-13 deletion (GAIN-383): which
 * account may be deleted, and why not. No database, no server-only import, so
 * the decision is unit-tested on its own. The deletion itself is
 * ./under13-deletion.ts (operator tool only).
 */

export type Under13Facts = {
  ageEligibility: AgeEligibility | null;
  ageDeterminedAt: Date | null;
  status: AccountStatus;
};

export type Under13Refusal =
  | "invalid_id"
  | "no_profile"
  | "admin_account"
  | "not_under_13"
  | "determination_mismatch";

export const UNDER_13_REFUSAL_TEXT: Record<Under13Refusal, string> = {
  invalid_id: "That isn't an account id.",
  no_profile: "No account has that id.",
  admin_account: "That account is on the admin allowlist. Refused.",
  not_under_13:
    "That account's age check is not recorded as under 13. Refused: this tool deletes only confirmed under-13 accounts.",
  determination_mismatch:
    "The account's age-check time doesn't match --confirm-determined-at. Run the dry run again and copy the value it prints.",
};

/**
 * The pure decision. `expectedDeterminedAt` is the ISO time the dry run
 * printed; omit it for the dry run itself.
 */
export function decideUnder13Deletion(
  targetId: string,
  facts: Under13Facts | null,
  opts: { isAdminTarget: boolean; expectedDeterminedAt?: string },
): { ok: true; determinedAt: string } | { ok: false; reason: Under13Refusal } {
  if (!isUuid(targetId)) return { ok: false, reason: "invalid_id" };
  if (!facts) return { ok: false, reason: "no_profile" };
  if (opts.isAdminTarget) return { ok: false, reason: "admin_account" };
  if (facts.ageEligibility !== "under_13" || facts.ageDeterminedAt === null) {
    return { ok: false, reason: "not_under_13" };
  }
  const determinedAt = facts.ageDeterminedAt.toISOString();
  if (
    opts.expectedDeterminedAt !== undefined &&
    opts.expectedDeterminedAt.trim() !== determinedAt
  ) {
    return { ok: false, reason: "determination_mismatch" };
  }
  return { ok: true, determinedAt };
}

export class Under13DeletionRefused extends Error {
  constructor(readonly reason: Under13Refusal) {
    super(UNDER_13_REFUSAL_TEXT[reason]);
    this.name = "Under13DeletionRefused";
  }
}
