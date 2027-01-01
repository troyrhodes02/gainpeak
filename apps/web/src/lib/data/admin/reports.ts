import "server-only";
import { DomainError, isUuid } from "@/lib/actions/result";
import { personName } from "@/lib/admin/types";
import { adminDb, inAdminTx, type AdminDb } from "./db";
import { recordAudit } from "./audit";
import { assertAdmin, type AdminActor } from "./identity";
import type {
  ReportReasonValue,
  ReportTargetKindValue,
} from "@overload/shared/moderation/reports";

/**
 * The owner's report queue (Launch readiness GAIN-377; design §7, spec §5).
 * It reads lifters' reports, which copy only published words, and the two
 * accounts' metadata. It never reads training content. Every action is
 * audited in the same transaction; a repeat changes nothing and records
 * nothing. Nothing is sent to either lifter.
 */

export type ReportView = "open" | "upheld" | "dismissed";
export const REPORTS_PAGE_SIZE = 50;
export { RESOLUTION_MAX } from "@/lib/admin/report-limits";
import { RESOLUTION_MAX } from "@/lib/admin/report-limits";

export type ReportPerson = {
  id: string;
  name: string | null;
  username: string | null;
  status: "active" | "suspended" | null;
};

export type ReportRowDto = {
  id: string;
  targetKind: ReportTargetKindValue;
  targetRef: string;
  reason: ReportReasonValue;
  note: string | null;
  snapshot: Record<string, unknown>;
  status: ReportView;
  resolution: string | null;
  createdAt: string;
  resolvedAt: string | null;
  reporter: ReportPerson;
  reported: ReportPerson & {
    displayName: string | null;
    bio: string | null;
  };
};

const FIELDS = {
  id: true,
  reporterUserId: true,
  reportedUserId: true,
  targetKind: true,
  targetRef: true,
  snapshot: true,
  reason: true,
  note: true,
  status: true,
  resolution: true,
  createdAt: true,
  resolvedAt: true,
} as const;

type Row = {
  id: string;
  reporterUserId: string;
  reportedUserId: string;
  targetKind: ReportTargetKindValue;
  targetRef: string;
  snapshot: unknown;
  reason: ReportReasonValue;
  note: string | null;
  status: ReportView;
  resolution: string | null;
  createdAt: Date;
  resolvedAt: Date | null;
};

export function parseReportView(raw: unknown): ReportView {
  return raw === "upheld" || raw === "dismissed" ? raw : "open";
}

async function people(db: AdminDb, ids: string[]) {
  const unique = [...new Set(ids)];
  const rows = unique.length
    ? await db.profile.findMany({
        where: { userId: { in: unique } },
        select: {
          userId: true,
          firstName: true,
          lastName: true,
          username: true,
          status: true,
          displayName: true,
          bio: true,
        },
      })
    : [];
  return new Map(rows.map((p) => [p.userId, p]));
}

function person(
  id: string,
  p:
    | {
        firstName: string | null;
        lastName: string | null;
        username: string | null;
        status: "active" | "suspended";
      }
    | undefined,
): ReportPerson {
  return {
    id,
    name: p
      ? personName({ firstName: p.firstName ?? "", lastName: p.lastName ?? "" })
      : null,
    username: p?.username ?? null,
    status: p?.status ?? null,
  };
}

function toDto(r: Row, who: Awaited<ReturnType<typeof people>>): ReportRowDto {
  const reported = who.get(r.reportedUserId);
  return {
    id: r.id,
    targetKind: r.targetKind,
    targetRef: r.targetRef,
    reason: r.reason,
    note: r.note,
    snapshot:
      r.snapshot && typeof r.snapshot === "object"
        ? (r.snapshot as Record<string, unknown>)
        : {},
    status: r.status,
    resolution: r.resolution,
    createdAt: r.createdAt.toISOString(),
    resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
    reporter: person(r.reporterUserId, who.get(r.reporterUserId)),
    reported: {
      ...person(r.reportedUserId, reported),
      displayName: reported?.displayName ?? null,
      bio: reported?.bio ?? null,
    },
  };
}

/** The queue: Open (oldest first, so nothing waits), or a resolved tab. */
export async function listReports(
  actor: AdminActor,
  view: ReportView,
  page = 1,
): Promise<{
  rows: ReportRowDto[];
  openCount: number;
  hasMore: boolean;
}> {
  assertAdmin(actor);
  const db = adminDb();
  const [rows, openCount] = await Promise.all([
    db.contentReport.findMany({
      select: FIELDS,
      where: { status: view },
      orderBy: [{ createdAt: view === "open" ? "asc" : "desc" }],
      take: REPORTS_PAGE_SIZE + 1,
      skip: (Math.max(1, page) - 1) * REPORTS_PAGE_SIZE,
    }),
    db.contentReport.count({ where: { status: "open" } }),
  ]);
  const pageRows = (rows as Row[]).slice(0, REPORTS_PAGE_SIZE);
  const who = await people(
    db,
    pageRows.flatMap((r) => [r.reporterUserId, r.reportedUserId]),
  );
  return {
    rows: pageRows.map((r) => toDto(r, who)),
    openCount,
    hasMore: rows.length > REPORTS_PAGE_SIZE,
  };
}

export async function getReport(
  actor: AdminActor,
  id: string,
): Promise<ReportRowDto | null> {
  assertAdmin(actor);
  if (!isUuid(id)) return null;
  const db = adminDb();
  const row = (await db.contentReport.findUnique({
    where: { id },
    select: FIELDS,
  })) as Row | null;
  if (!row) return null;
  const who = await people(db, [row.reporterUserId, row.reportedUserId]);
  return toDto(row, who);
}

async function reportFor(tx: AdminDb, id: string) {
  if (!isUuid(id)) throw new DomainError("not_found", "That report is gone.");
  const row = (await tx.contentReport.findUnique({
    where: { id },
    select: FIELDS,
  })) as Row | null;
  if (!row) throw new DomainError("not_found", "That report is gone.");
  return row;
}

/** Upheld or dismissed, with the owner's note. A resolved report stays. */
export async function resolveReport(
  actor: AdminActor,
  id: string,
  outcome: unknown,
  rawNote: unknown,
): Promise<{ changed: boolean }> {
  assertAdmin(actor);
  if (outcome !== "upheld" && outcome !== "dismissed") {
    throw new DomainError("validation_error", "Choose upheld or dismissed.");
  }
  const note = typeof rawNote === "string" ? rawNote.trim() : "";
  if (!note || note.length > RESOLUTION_MAX) {
    throw new DomainError(
      "validation_error",
      `Add a note of up to ${RESOLUTION_MAX} characters.`,
    );
  }
  return inAdminTx(async (tx) => {
    const row = await reportFor(tx, id);
    const { count } = await tx.contentReport.updateMany({
      where: { id: row.id, status: "open" },
      data: {
        status: outcome,
        resolution: note,
        resolvedByUserId: actor.userId,
        resolvedAt: new Date(),
      },
    });
    if (count === 0) return { changed: false };
    await recordAudit(tx, actor, {
      action: "report_resolved",
      targetUserId: row.reportedUserId,
    });
    return { changed: true };
  });
}

/** Clears the reported account's display name or bio (to empty). */
export async function clearReportedProfileField(
  actor: AdminActor,
  id: string,
  field: "displayName" | "bio",
): Promise<{ changed: boolean }> {
  assertAdmin(actor);
  return inAdminTx(async (tx) => {
    const row = await reportFor(tx, id);
    const { count } = await tx.profile.updateMany({
      where: { userId: row.reportedUserId, [field]: { not: null } },
      data: { [field]: null },
    });
    if (count === 0) return { changed: false };
    await recordAudit(tx, actor, {
      action:
        field === "displayName"
          ? "profile_display_name_cleared"
          : "profile_bio_cleared",
      targetUserId: row.reportedUserId,
    });
    return { changed: true };
  });
}

/** Revokes the reported share link (its owner can share again). */
export async function revokeReportedShare(
  actor: AdminActor,
  id: string,
): Promise<{ changed: boolean }> {
  assertAdmin(actor);
  return inAdminTx(async (tx) => {
    const row = await reportFor(tx, id);
    if (row.targetKind !== "share_link") {
      throw new DomainError("validation_error", "This report isn't a link.");
    }
    const { count } = await tx.workoutShare.updateMany({
      where: {
        code: row.targetRef,
        userId: row.reportedUserId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
    if (count === 0) return { changed: false };
    await recordAudit(tx, actor, {
      action: "share_revoked_by_admin",
      targetUserId: row.reportedUserId,
    });
    return { changed: true };
  });
}

/** Withdraws the reported invitation while it is still pending. */
export async function withdrawReportedInvitation(
  actor: AdminActor,
  id: string,
): Promise<{ changed: boolean }> {
  assertAdmin(actor);
  return inAdminTx(async (tx) => {
    const row = await reportFor(tx, id);
    if (row.targetKind !== "invitation") {
      throw new DomainError(
        "validation_error",
        "This report isn't an invitation.",
      );
    }
    const { count } = await tx.shareInvitation.updateMany({
      where: {
        id: row.targetRef,
        userId: row.reportedUserId,
        status: "pending",
      },
      data: { status: "withdrawn", respondedAt: new Date() },
    });
    if (count === 0) return { changed: false };
    await recordAudit(tx, actor, {
      action: "invitation_withdrawn_by_admin",
      targetUserId: row.reportedUserId,
    });
    return { changed: true };
  });
}
