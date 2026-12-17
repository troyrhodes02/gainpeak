-- Weight Units (A4c, GainPeak 2.0 E8a). HAND-WRITTEN, reviewed.
-- After 9x (A3b). Independent of 9z (O2-C): overload-dev applied 9z before
-- this file existed, and Prisma applies a later-added 9y there without
-- complaint (proved on the embedded test database; RD-C-62, RD-E-90).
-- Production applies 9x -> 9y -> 9z in name order.
--
-- Additive only: one enum, one defaulted column, two nullable columns, two
-- CHECKs. No UPDATE, no backfill, no existing value changes. Nothing is
-- dropped, renamed or cascaded. No table is created, so no RLS statement is
-- needed: "profiles", "logged_sets" and "goals" keep RLS enabled with no
-- policies (deny-all to the Data API). The ownership triggers are unaffected.
--
--   profiles.weight_unit: the account's display and entry unit, 'lb' for
--     every existing and new account. A view preference only: it never
--     rewrites a stored weight and is never used to interpret a number.
--   logged_sets.weight_kg / goals.target_weight_kg: the kilograms exactly as
--     typed, NULL when typed in pounds (and for a bodyweight set). The
--     existing *_lbs column stays the canonical value every comparison,
--     e1RM, goal, record and baseline reads; for a kg entry the CHECK pins it
--     to round(kg / 0.45359237, 2), so the pair can never disagree.
--
-- ADD COLUMN with a constant default, and a nullable column with none, are
-- catalog-only changes on Postgres 11+. The CHECKs validate once by scanning
-- the two tables; every existing row has NULL kg, so they pass.
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "weight_unit" AS ENUM ('lb', 'kg');

ALTER TABLE "profiles"
  ADD COLUMN "weight_unit" "weight_unit" NOT NULL DEFAULT 'lb';

ALTER TABLE "logged_sets" ADD COLUMN "weight_kg" DECIMAL(6,2);
ALTER TABLE "logged_sets" ADD CONSTRAINT "logged_sets_weight_kg_check" CHECK (
  "weight_kg" IS NULL OR (
    "weight_kg" > 0 AND "weight_kg" <= 4535.92
    AND "weight_lbs" IS NOT NULL
    AND "weight_lbs" = round("weight_kg" / 0.45359237, 2)
  )
);

ALTER TABLE "goals" ADD COLUMN "target_weight_kg" DECIMAL(6,2);
ALTER TABLE "goals" ADD CONSTRAINT "goals_target_weight_kg_check" CHECK (
  "target_weight_kg" IS NULL OR (
    "target_weight_kg" > 0 AND "target_weight_kg" <= 4535.92
    AND "target_weight_lbs" = round("target_weight_kg" / 0.45359237, 2)
  )
);
