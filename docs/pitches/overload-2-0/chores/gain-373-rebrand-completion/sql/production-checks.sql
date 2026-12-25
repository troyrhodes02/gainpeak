-- GAIN-375: read-only Production checks around migrations 9x -> 9y -> 9z.
-- Prints counts, hashes and object names only; never a name, email or value
-- tied to a person. Run each block in the Supabase SQL editor (gainpeak-prod).

-- A. BEFORE and AFTER (results must be equal). Take "before" right after the
--    backup: lifters keep logging, so an older baseline will not match.
SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || coalesce(weight_lbs::text, '-') || ':' ||
                      reps::text || ':' || coalesce(rir::text, '-'), ',' ORDER BY id)) AS md5
  FROM "logged_sets";
SELECT count(*)::int AS n, sum(target_weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || target_weight_lbs::text || ':' ||
                      target_reps::text || ':' || status::text, ',' ORDER BY id)) AS md5
  FROM "goals";
SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || weight_lbs::text, ',' ORDER BY id)) AS md5
  FROM "gym_exercise_baselines";
SELECT count(*)::int AS n FROM "profiles";
SELECT count(*)::int AS logged_exercises FROM "logged_exercises";
SELECT count(*)::int AS logged_sessions FROM "logged_sessions";

-- B. BEFORE only: nothing from 9x/9y/9z exists yet (all 0), and the last
--    applied migration is 9w_privacy_defaults with nothing unfinished.
SELECT (SELECT count(*) FROM pg_type WHERE typname = 'weight_unit')::int AS weight_unit_type,
       (SELECT count(*) FROM pg_type WHERE typname = 'ProfileVisibility')::int AS profile_visibility_type,
       (SELECT count(*) FROM information_schema.columns
         WHERE table_name = 'logged_exercises' AND column_name = 'added_at')::int AS added_at_column;
SELECT migration_name, finished_at IS NOT NULL AS finished
  FROM "_prisma_migrations" ORDER BY started_at DESC LIMIT 1;
SELECT count(*)::int AS unfinished FROM "_prisma_migrations"
 WHERE finished_at IS NULL AND rolled_back_at IS NULL;

-- C. AFTER only.
-- C1. Migration history: the three are finished, nothing unfinished.
SELECT migration_name, finished_at IS NOT NULL AS finished, rolled_back_at IS NOT NULL AS rolled_back
  FROM "_prisma_migrations"
 WHERE migration_name IN ('9x_planned_added_exercises', '9y_weight_units', '9z_profile_visibility')
 ORDER BY migration_name;
SELECT count(*)::int AS unfinished FROM "_prisma_migrations"
 WHERE finished_at IS NULL AND rolled_back_at IS NULL;

-- C2. 9x: added_at exists, nullable, all NULL; the constraints, the trigger
--     (with added_at in UPDATE OF) and the function's grants are in place.
SELECT is_nullable, data_type FROM information_schema.columns
 WHERE table_name = 'logged_exercises' AND column_name = 'added_at';
SELECT count(*)::int AS added_rows FROM "logged_exercises" WHERE added_at IS NOT NULL;
SELECT conname, convalidated, pg_get_constraintdef(oid) AS def FROM pg_constraint
 WHERE conname IN ('logged_exercises_added_shape_check', 'logged_sessions_kind_shape_check')
 ORDER BY conname;
SELECT pg_get_triggerdef(oid) AS def FROM pg_trigger
 WHERE tgname = 'logged_exercises_snapshot_matches_kind';
SELECT has_function_privilege('anon', 'overload_logged_exercise_snapshot_matches_kind()', 'EXECUTE') AS anon_can_execute,
       has_function_privilege('authenticated', 'overload_logged_exercise_snapshot_matches_kind()', 'EXECUTE') AS authenticated_can_execute;

-- C3. 9y: nothing in kilograms yet, every profile reads pounds (all 0), and
--     both CHECKs exist and are validated (two rows, true).
SELECT (SELECT count(*) FROM "logged_sets" WHERE weight_kg IS NOT NULL)::int AS kg_sets,
       (SELECT count(*) FROM "goals" WHERE target_weight_kg IS NOT NULL)::int AS kg_goals,
       (SELECT count(*) FROM "profiles" WHERE weight_unit <> 'lb')::int AS kg_profiles;
SELECT conname, convalidated FROM pg_constraint
 WHERE conname IN ('logged_sets_weight_kg_check', 'goals_target_weight_kg_check')
 ORDER BY conname;

-- C4. 9z: one row, only_me | only_me | only_me | <all profiles>.
SELECT recent_bests_visibility, workout_count_visibility, current_block_visibility, count(*)::int
  FROM "profiles" GROUP BY 1, 2, 3;

-- C5. Row-level security is still on for every public table (0 rows).
SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;
