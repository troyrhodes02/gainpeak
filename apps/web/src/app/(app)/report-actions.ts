"use server";

import { DomainError } from "@/lib/actions/result";
import { requireAccount } from "@/lib/data/account";
import { submitReport } from "@/lib/data/content-reports";
import type { SubmitReportRequest } from "@overload/shared/moderation/reports";

export type ReportActionResult =
  { ok: true } | { ok: false; message: string; field?: "reason" | "note" };

/**
 * The web report dialog's submit (Launch readiness GAIN-377). The reporter is
 * the session's account; the target is resolved on the server from what the
 * reporter can see.
 */
export async function reportAction(
  input: SubmitReportRequest,
): Promise<ReportActionResult> {
  const account = await requireAccount();
  try {
    await submitReport(account, {
      target: input?.target,
      ref: input?.ref,
      reason: input?.reason,
      note: input?.note,
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof DomainError) {
      const details = (error.details ?? {}) as Record<string, string>;
      return {
        ok: false,
        message: error.message,
        field: details.reason ? "reason" : details.note ? "note" : undefined,
      };
    }
    console.error(
      "reports: submit failed",
      error instanceof Error ? error.name : "unknown",
    );
    return { ok: false, message: "Couldn't send that. Try again." };
  }
}
