import "server-only";
import { DomainError, isUniqueViolation, isUuid } from "@/lib/actions/result";
import { throttleRequest } from "@/lib/accounts/throttle";
import { prisma } from "@/lib/db";
import type { Account } from "./account";
import { reportTargetForInvitation, resolvePerson } from "./social-access";
import { shareOwnerForReport } from "./workout-share-access";
import {
  isReportReason,
  isReportTargetKind,
  parseReportNote,
  REPORT_COPY,
  type ReportReasonValue,
  type ReportTargetKindValue,
} from "@overload/shared/moderation/reports";
import { usernameParam } from "@overload/shared/social/validate";
import { publishedTexts } from "@overload/shared/moderation/filter";

/**
 * THE REPORT WRITER (Launch readiness GAIN-377; spec §5). The only code that
 * writes `content_reports`, which is admin-only for every other reader: the
 * account-scoped client refuses it, so this module writes it through the raw
 * client with the reporter's id from the acting account (never from input).
 *
 * A lifter can report only what they can see: a person they can resolve, an
 * invitation addressed to them, or a share link they can open. The report
 * copies the published words they saw (names, titles, exercise names; never
 * weights, reps or other training values) so the owner can review it after
 * the content changes. Anything else answers the same neutral "not
 * available", so a report reveals nothing a lifter couldn't already see.
 * Reporting the same open thing again is accepted and changes nothing.
 */

const SNAPSHOT_MAX_BYTES = 8192;

type Input = {
  target: unknown;
  ref: unknown;
  reason: unknown;
  note?: unknown;
};

function fit(snapshot: Record<string, unknown>): Record<string, unknown> {
  const names = Array.isArray(snapshot.names) ? [...snapshot.names] : null;
  let s = snapshot;
  while (
    Buffer.byteLength(JSON.stringify(s)) > SNAPSHOT_MAX_BYTES &&
    names &&
    names.length
  ) {
    names.pop();
    s = { ...snapshot, names };
  }
  return s;
}

type Target = {
  reportedUserId: string;
  targetRef: string;
  snapshot: Record<string, unknown>;
};

async function resolveTarget(
  account: Account,
  kind: ReportTargetKindValue,
  ref: unknown,
): Promise<Target | null> {
  if (typeof ref !== "string" || ref.length > 64) return null;
  if (kind === "profile") {
    const username = usernameParam(ref);
    if (!username) return null;
    const person = await resolvePerson(account, username);
    if (!person || person.relationship === "self") return null;
    return {
      reportedUserId: person.personId,
      targetRef: person.username,
      snapshot: {
        username: person.username,
        displayName: person.displayName,
        bio: person.bio,
      },
    };
  }
  if (kind === "invitation") {
    if (!isUuid(ref)) return null;
    const inv = await reportTargetForInvitation(account, ref);
    if (!inv) return null;
    return {
      reportedUserId: inv.senderId,
      targetRef: ref,
      snapshot: {
        username: inv.username,
        displayName: inv.displayName,
        kind: inv.kind,
        title: inv.title,
        names: publishedTexts(inv.snapshot),
      },
    };
  }
  const share = await shareOwnerForReport(account, ref);
  if (!share) return null;
  return {
    reportedUserId: share.ownerId,
    targetRef: share.code,
    snapshot: {
      kind: share.kind,
      title: share.title,
      names: publishedTexts(share.snapshot),
    },
  };
}

export async function submitReport(
  account: Account,
  input: Input,
): Promise<{ ok: true }> {
  if (!isReportTargetKind(input.target)) {
    throw new DomainError("validation_error", REPORT_COPY.gone);
  }
  if (!isReportReason(input.reason)) {
    throw new DomainError("validation_error", REPORT_COPY.reasonRequired, {
      reason: REPORT_COPY.reasonRequired,
    });
  }
  const note = parseReportNote(input.note);
  if (!note.ok) {
    throw new DomainError("validation_error", REPORT_COPY.noteTooLong, {
      note: REPORT_COPY.noteTooLong,
    });
  }
  // Counted before the target is resolved, so probing for what exists costs
  // the same as reporting. Fails closed.
  const limit = await throttleRequest("content_report", account.userId);
  if (limit.failed) throw new Error("report throttle unavailable");
  if (!limit.allowed) {
    throw new DomainError("rate_limited", REPORT_COPY.limited);
  }
  const target = await resolveTarget(account, input.target, input.ref);
  if (!target || target.reportedUserId === account.userId) {
    throw new DomainError("not_found", REPORT_COPY.gone);
  }
  const reason: ReportReasonValue = input.reason;
  try {
    await prisma.contentReport.create({
      data: {
        reporterUserId: account.userId,
        reportedUserId: target.reportedUserId,
        targetKind: input.target,
        targetRef: target.targetRef,
        snapshot: fit(target.snapshot) as object,
        reason,
        note: note.note,
      },
      select: { id: true },
    });
  } catch (error) {
    // Already reported and still open: the same answer, nothing new stored.
    if (!isUniqueViolation(error)) throw error;
  }
  return { ok: true };
}
