-- Launch readiness (GAIN-377): reports and moderation (App Review 1.2).
-- HAND-WRITTEN, reviewed. Owner-approved 2026-12-30 for gainpeak-dev
-- (docs/pitches/mvp-6-public-mobile/launch-readiness/migration-proposal.md).
-- After a0.
--
-- Additive only: three enums, one new ADMIN-ONLY table and new enum values.
-- content_reports has no owner column and NO foreign keys (like
-- admin_audit_entries): a report is a moderation record that outlives either
-- account and never blocks account deletion (owner decision R-5; the
-- 12-month purge of snapshot and note is a documented owner step).
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "ReportTargetKind" AS ENUM ('profile', 'invitation', 'share_link');
CREATE TYPE "ReportReason" AS ENUM ('harassment', 'hate', 'sexual', 'impersonation', 'spam', 'other');
CREATE TYPE "ReportStatus" AS ENUM ('open', 'upheld', 'dismissed');

CREATE TABLE "content_reports" (
    "id" UUID NOT NULL,
    -- Resolved on the server from the reporter's session and the target;
    -- never taken from the client.
    "reporter_user_id" UUID NOT NULL,
    "reported_user_id" UUID NOT NULL,
    "target_kind" "ReportTargetKind" NOT NULL,
    -- The username at the time, the invitation id, or the share code.
    "target_ref" TEXT NOT NULL,
    -- What the reporter saw, copied at report time (published words only).
    "snapshot" JSONB NOT NULL,
    "reason" "ReportReason" NOT NULL,
    "note" TEXT,
    "status" "ReportStatus" NOT NULL DEFAULT 'open',
    "resolution" TEXT,
    "resolved_by_user_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolved_at" TIMESTAMPTZ,
    CONSTRAINT "content_reports_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "content_reports_not_self_check" CHECK ("reporter_user_id" <> "reported_user_id"),
    CONSTRAINT "content_reports_target_ref_check" CHECK (char_length("target_ref") BETWEEN 1 AND 64),
    CONSTRAINT "content_reports_snapshot_check" CHECK (jsonb_typeof("snapshot") = 'object' AND pg_column_size("snapshot") <= 8192),
    CONSTRAINT "content_reports_note_check" CHECK ("note" IS NULL OR char_length("note") BETWEEN 1 AND 500),
    CONSTRAINT "content_reports_resolution_check" CHECK ("resolution" IS NULL OR char_length("resolution") BETWEEN 1 AND 500),
    CONSTRAINT "content_reports_resolved_check" CHECK (
      ("status" = 'open') = ("resolved_at" IS NULL)
      AND ("status" = 'open') = ("resolved_by_user_id" IS NULL)
      AND ("status" = 'open') = ("resolution" IS NULL))
);
-- One open report per reporter per target.
CREATE UNIQUE INDEX "content_reports_open_once"
  ON "content_reports" ("reporter_user_id", "target_kind", "target_ref")
  WHERE "status" = 'open';
CREATE INDEX "content_reports_status_created_at_idx" ON "content_reports" ("status", "created_at");
CREATE INDEX "content_reports_reported_user_id_idx" ON "content_reports" ("reported_user_id");

-- Deny-all. Do not add policies for anon or authenticated.
ALTER TABLE "content_reports" ENABLE ROW LEVEL SECURITY;

-- Reports per account (10 a day).
ALTER TYPE "auth_throttle_action" ADD VALUE IF NOT EXISTS 'content_report';
-- Admin moderation actions (each audited, ids only).
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'report_resolved';
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'profile_display_name_cleared';
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'profile_bio_cleared';
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'share_revoked_by_admin';
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'invitation_withdrawn_by_admin';
