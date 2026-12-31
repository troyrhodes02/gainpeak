import "server-only";
import { DomainError, isUuid } from "@/lib/actions/result";
import { personName } from "@/lib/admin/types";
import { adminDb, inAdminTx } from "./db";
import { recordAudit } from "./audit";
import { assertAdmin, type AdminActor } from "./identity";

/**
 * The owner's under-13 process (Launch readiness GAIN-376; runbook §under-13).
 * An account whose age check said under 13 is restricted, never deleted
 * automatically. The owner can list them and, when support confirms the
 * outcome was a mistake, clear the age check so the person can do it again.
 * Only the outcome is stored; there is no date of birth to show.
 */

export type Under13Row = {
  id: string;
  name: string | null;
  username: string | null;
  determinedAt: string | null;
  createdAt: string;
};

export async function listUnder13(actor: AdminActor): Promise<Under13Row[]> {
  assertAdmin(actor);
  const rows = await adminDb().profile.findMany({
    where: { ageEligibility: "under_13" },
    select: {
      userId: true,
      firstName: true,
      lastName: true,
      username: true,
      ageDeterminedAt: true,
      createdAt: true,
    },
    orderBy: [{ ageDeterminedAt: "asc" }],
    take: 200,
  });
  return rows.map((p) => ({
    id: p.userId,
    name: personName({
      firstName: p.firstName ?? "",
      lastName: p.lastName ?? "",
    }),
    username: p.username,
    determinedAt: p.ageDeterminedAt ? p.ageDeterminedAt.toISOString() : null,
    createdAt: p.createdAt.toISOString(),
  }));
}

/** Clears the age check's outcome so the account is asked again. Audited. */
export async function clearAgeDetermination(
  actor: AdminActor,
  targetId: string,
): Promise<{ changed: boolean }> {
  assertAdmin(actor);
  if (!isUuid(targetId)) throw new DomainError("not_found", "No such account.");
  return inAdminTx(async (tx) => {
    const { count } = await tx.profile.updateMany({
      where: { userId: targetId, ageEligibility: { not: null } },
      data: {
        ageEligibility: null,
        ageDeterminedAt: null,
        guardianPermissionAt: null,
      },
    });
    if (count === 0) return { changed: false };
    await recordAudit(tx, actor, {
      action: "age_determination_cleared",
      targetUserId: targetId,
    });
    return { changed: true };
  });
}
