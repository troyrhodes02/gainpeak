-- Overload 2.0 C (O2-C): Granular Social Privacy. HAND-WRITTEN, reviewed.
-- After 9x (A3b) and the reserved 9y (A4c); independent of 9y.
--
-- Additive only. One enum and three columns on "profiles", one per category
-- the owner approved (README OD-16, 2026-12-14). Every existing row gets 'only_me': nothing
-- is shown to anyone until its owner chooses. No backfill, and
-- privacy_chosen_at is not touched (RD-C-60). No new table, so no RLS change:
-- "profiles" keeps RLS enabled with no policies (deny-all to the Data API).
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "ProfileVisibility" AS ENUM ('only_me', 'friends');

ALTER TABLE "profiles"
  ADD COLUMN "recent_bests_visibility"  "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "workout_count_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "current_block_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me';
