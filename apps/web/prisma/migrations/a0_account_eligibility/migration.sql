-- Launch readiness (GAIN-376): age eligibility and legal acceptance.
-- HAND-WRITTEN, reviewed. Owner-approved 2026-12-30 for gainpeak-dev
-- (docs/pitches/mvp-6-public-mobile/launch-readiness/migration-proposal.md).
-- Sorts after 9z ('9' < 'a').
--
-- Additive only: three nullable columns on "profiles" and one new owned,
-- append-only table. NO BACKFILL: every existing account keeps
-- age_eligibility NULL ("not yet determined"), which the application never
-- reads as eligible and never as under 13. No acceptance rows are invented.
-- No date of birth is stored anywhere: only the outcome and its time.
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "AgeEligibility" AS ENUM ('adult', 'minor', 'under_13');
CREATE TYPE "LegalDocument" AS ENUM ('terms', 'privacy');
CREATE TYPE "ClientKind" AS ENUM ('web', 'ios');

ALTER TABLE "profiles"
  ADD COLUMN "age_eligibility"        "AgeEligibility",
  ADD COLUMN "age_determined_at"      TIMESTAMPTZ,
  ADD COLUMN "guardian_permission_at" TIMESTAMPTZ;

-- The outcome and its time are set together, or neither.
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_age_determined_pair_check"
  CHECK (("age_eligibility" IS NULL) = ("age_determined_at" IS NULL));
-- A minor has acknowledged a parent's or guardian's permission; nobody else
-- records one.
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_guardian_permission_check"
  CHECK ((COALESCE("age_eligibility"::text, '') = 'minor') = ("guardian_permission_at" IS NOT NULL));

-- Versioned acceptance records, owned by the account. Append-only: an
-- acceptance is never edited. Deleted with the account (owner decision R-3).
CREATE TABLE "legal_acceptances" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "document" "LegalDocument" NOT NULL,
    "version" TEXT NOT NULL,
    "accepted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "client" "ClientKind" NOT NULL,
    CONSTRAINT "legal_acceptances_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "legal_acceptances_version_check" CHECK ("version" ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
);
CREATE UNIQUE INDEX "legal_acceptances_user_id_document_version_key"
  ON "legal_acceptances" ("user_id", "document", "version");
ALTER TABLE "legal_acceptances" ADD CONSTRAINT "legal_acceptances_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "profiles"("user_id") ON DELETE RESTRICT ON UPDATE RESTRICT;
CREATE TRIGGER "legal_acceptances_user_id_immutable" BEFORE UPDATE OF "user_id" ON "legal_acceptances"
  FOR EACH ROW EXECUTE FUNCTION "overload_user_id_immutable"();
-- No UPDATE from any path (shared function from 9g). DELETE stays possible
-- for the account-deletion module only (the application's single deleter).
CREATE TRIGGER "legal_acceptances_no_update" BEFORE UPDATE ON "legal_acceptances"
  FOR EACH ROW EXECUTE FUNCTION "overload_reject_change"();

-- Deny-all. Do not add policies for anon or authenticated.
ALTER TABLE "legal_acceptances" ENABLE ROW LEVEL SECURITY;

-- Refused under-13 sign-up attempts, per hashed request fingerprint.
ALTER TYPE "auth_throttle_action" ADD VALUE IF NOT EXISTS 'age_check';
-- The audited admin reset of a mistaken age determination.
ALTER TYPE "AdminAuditAction" ADD VALUE IF NOT EXISTS 'age_determination_cleared';
