-- Roll-forward for a 9x_planned_added_exercises that stopped partway (GAIN-375).
-- One transaction; skips what already exists; safe to run again.
BEGIN;
SET LOCAL lock_timeout = '5s';
ALTER TABLE "logged_exercises" ADD COLUMN IF NOT EXISTS "added_at" TIMESTAMPTZ;
ALTER TABLE "logged_sessions" DROP CONSTRAINT IF EXISTS "logged_sessions_kind_shape_check";
ALTER TABLE "logged_sessions" ADD CONSTRAINT "logged_sessions_kind_shape_check" CHECK (
  "kind" = 'planned'
  OR ("kind" = 'wing_it' AND "session_id" IS NULL AND "mesocycle_id" IS NULL AND "gym_id" IS NOT NULL)
);
DO $do$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'logged_exercises_added_shape_check') THEN
    ALTER TABLE "logged_exercises" ADD CONSTRAINT "logged_exercises_added_shape_check" CHECK (
      "added_at" IS NULL
      OR ("planned_sets" IS NULL AND "target_rep_min" IS NULL AND "target_rep_max" IS NULL
          AND "session_exercise_id" IS NULL)
    );
  END IF;
END $do$;
CREATE OR REPLACE FUNCTION "overload_logged_exercise_snapshot_matches_kind"() RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = public
  AS $$
DECLARE
  parent_kind "LoggedSessionKind";
BEGIN
  IF TG_OP = 'UPDATE' AND NEW."added_at" IS DISTINCT FROM OLD."added_at" THEN
    RAISE EXCEPTION 'logged_exercises.added_at is immutable'
      USING ERRCODE = 'check_violation';
  END IF;
  SELECT "kind" INTO parent_kind FROM "logged_sessions" WHERE "id" = NEW."logged_session_id";
  IF parent_kind IS NULL THEN
    RETURN NEW; -- the foreign key reports a missing parent
  END IF;
  IF parent_kind = 'wing_it' AND NEW."planned_sets" IS NOT NULL THEN
    RAISE EXCEPTION 'a Wing-It workout exercise has no plan snapshot'
      USING ERRCODE = 'check_violation';
  END IF;
  IF parent_kind = 'wing_it' AND NEW."added_at" IS NOT NULL THEN
    RAISE EXCEPTION 'a Wing-It workout exercise is never marked added'
      USING ERRCODE = 'check_violation';
  END IF;
  IF parent_kind = 'planned' AND NEW."planned_sets" IS NULL AND NEW."added_at" IS NULL THEN
    RAISE EXCEPTION 'a planned workout exercise keeps its plan snapshot'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS "logged_exercises_snapshot_matches_kind" ON "logged_exercises";
CREATE TRIGGER "logged_exercises_snapshot_matches_kind"
  BEFORE INSERT OR UPDATE OF "planned_sets", "target_rep_min", "target_rep_max", "logged_session_id", "added_at"
  ON "logged_exercises"
  FOR EACH ROW EXECUTE FUNCTION "overload_logged_exercise_snapshot_matches_kind"();
REVOKE ALL ON FUNCTION "overload_logged_exercise_snapshot_matches_kind"() FROM PUBLIC;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    REVOKE ALL ON FUNCTION "overload_logged_exercise_snapshot_matches_kind"() FROM anon;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE ALL ON FUNCTION "overload_logged_exercise_snapshot_matches_kind"() FROM authenticated;
  END IF;
END $$;
COMMIT;
