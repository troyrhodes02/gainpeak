-- Roll-forward for a 9z_profile_visibility that stopped partway (GAIN-375).
-- One transaction; skips what already exists; safe to run again.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $do$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProfileVisibility') THEN
    CREATE TYPE "ProfileVisibility" AS ENUM ('only_me', 'friends');
  END IF;
END $do$;
ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "recent_bests_visibility"  "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN IF NOT EXISTS "workout_count_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN IF NOT EXISTS "current_block_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me';
COMMIT;
