"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/data/admin/identity";
import {
  clearReportedProfileField,
  resolveReport,
  revokeReportedShare,
  withdrawReportedInvitation,
} from "@/lib/data/admin/reports";
import { clearAgeDetermination } from "@/lib/data/admin/eligibility";
import { toActionResult, type ActionResult } from "@/lib/actions/result";

/**
 * The report queue's actions (Launch readiness GAIN-377; design §7). The
 * admin check runs first: a non-admin calling these directly gets the
 * not-found response before any argument is read. Each is audited in its
 * own transaction; a repeat changes nothing.
 */
type Op =
  "clear_display_name" | "clear_bio" | "revoke_share" | "withdraw_invitation";

export async function reportOpAction(
  reportId: string,
  op: Op,
): Promise<ActionResult<{ changed: boolean }>> {
  const actor = await requireAdmin();
  const result = await toActionResult(() => {
    switch (op) {
      case "clear_display_name":
        return clearReportedProfileField(actor, reportId, "displayName");
      case "clear_bio":
        return clearReportedProfileField(actor, reportId, "bio");
      case "revoke_share":
        return revokeReportedShare(actor, reportId);
      case "withdraw_invitation":
        return withdrawReportedInvitation(actor, reportId);
      default:
        throw new Error("unknown report op");
    }
  }, "Couldn't save. Nothing changed.");
  if (result.ok) refresh();
  return result;
}

export async function resolveReportAction(
  reportId: string,
  outcome: string,
  note: string,
): Promise<ActionResult<{ changed: boolean }>> {
  const actor = await requireAdmin();
  const result = await toActionResult(
    () => resolveReport(actor, reportId, outcome, note),
    "Couldn't save. Nothing changed.",
  );
  if (result.ok) refresh();
  return result;
}

export async function clearAgeDeterminationAction(
  targetId: string,
): Promise<ActionResult<{ changed: boolean }>> {
  const actor = await requireAdmin();
  const result = await toActionResult(
    () => clearAgeDetermination(actor, targetId),
    "Couldn't save. Nothing changed.",
  );
  if (result.ok) refresh();
  return result;
}
