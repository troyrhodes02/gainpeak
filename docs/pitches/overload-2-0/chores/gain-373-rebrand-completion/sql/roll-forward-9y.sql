-- Roll-forward for a 9y_weight_units that stopped partway (GAIN-375; same as E runbook section 7.5).
-- One transaction; skips what already exists; safe to run again.
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'weight_unit') THEN
    CREATE TYPE "weight_unit" AS ENUM ('lb', 'kg');
  END IF;
END $$;
ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "weight_unit" "weight_unit" NOT NULL DEFAULT 'lb';
ALTER TABLE "logged_sets" ADD COLUMN IF NOT EXISTS "weight_kg" DECIMAL(6,2);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'logged_sets_weight_kg_check') THEN
    ALTER TABLE "logged_sets" ADD CONSTRAINT "logged_sets_weight_kg_check" CHECK (
      "weight_kg" IS NULL OR (
        "weight_kg" > 0 AND "weight_kg" <= 4535.92
        AND "weight_lbs" IS NOT NULL
        AND "weight_lbs" = round("weight_kg" / 0.45359237, 2)
      )
    );
  END IF;
END $$;
ALTER TABLE "goals" ADD COLUMN IF NOT EXISTS "target_weight_kg" DECIMAL(6,2);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'goals_target_weight_kg_check') THEN
    ALTER TABLE "goals" ADD CONSTRAINT "goals_target_weight_kg_check" CHECK (
      "target_weight_kg" IS NULL OR (
        "target_weight_kg" > 0 AND "target_weight_kg" <= 4535.92
        AND "target_weight_lbs" = round("target_weight_kg" / 0.45359237, 2)
      )
    );
  END IF;
END $$;
COMMIT;
