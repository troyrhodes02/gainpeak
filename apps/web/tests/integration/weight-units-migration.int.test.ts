import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { getTestPrisma } from "./support/db";
import {
  createActiveTestMesocycle,
  createTestExercise,
  createTestSession,
  createTestSessionExercise,
} from "./support/plan-factories";
import { createTestAccount, defaultAccount } from "./support/accounts";
import {
  createRehearsalDatabase,
  migrationNames,
  migrationsUpTo,
  type RehearsalDb,
} from "./support/rehearsal";
import type { Account } from "@/lib/data/account";
import { logSet } from "@/lib/logging/logged-sets";
import { completeWorkout, startOrResumeWorkout } from "@/lib/logging/sessions";
import { createGoal } from "@/lib/goals/goals";

/**
 * Weight Units (A4c spec §9.2, §15.1, §17 Integrity; GainPeak RD-E-90):
 * migration 9y_weight_units, rehearsed in separate throwaway databases inside
 * the embedded test Postgres (never Supabase).
 *
 *  - On real-shaped history (written through the app's own modules, then
 *    copied row for row into a database migrated up to 9y's predecessor),
 *    applying 9y changes no existing value: the spec's §15.1 figures (count,
 *    sum, md5 of every set's id, weight, reps and RIR; the same for goals and
 *    baselines; the profile count) are equal before and after. Every new
 *    column reads NULL / 'lb', and both CHECKs are present and validated.
 *  - In both orders: Production's name order (9x → 9y → 9z) and overload-dev's
 *    (9z already applied, then 9y).
 *  - No table is added; every touched table keeps RLS on with no policy.
 *  - RD-C-62 / RD-E-90 with the REAL 9y: with everything through 9z applied
 *    first (overload-dev's state), `prisma migrate deploy` applies 9y and
 *    `prisma migrate status` then reports the history clean; a fresh database
 *    deploys every migration in name order and is clean too. The CLI runs
 *    against the rehearsal database only, through a temporary config naming
 *    it (no .env is read).
 */

const WEB_ROOT = path.resolve(__dirname, "..", "..");
const NINE_Y = "9y_weight_units";
const NINE_Z = "9z_profile_visibility";

/** Every migration before 9y (through 9x), in name order. */
const before9y = () => migrationsUpTo("9x_planned_added_exercises");

/** Tables copied from the app-written source, parents first. */
const COPY_TABLES = [
  "profiles",
  "exercises",
  "gyms",
  "mesocycles",
  "sessions",
  "session_exercises",
  "logged_sessions",
  "logged_exercises",
  "logged_sets",
  "goals",
  "gym_exercise_baselines",
] as const;

let db: RehearsalDb | undefined;

afterEach(async () => {
  await db?.drop();
  db = undefined;
});

/** Real-shaped history through the app's own modules, in the test database. */
async function writeHistory() {
  const a = await defaultAccount();
  const b = await createTestAccount();
  for (const owner of [a, b]) await historyFor(owner);
}

async function historyFor(owner: Account) {
  const userId = owner.userId;
  const meso = await createActiveTestMesocycle({ userId });
  const machine = await createTestExercise({
    name: "Chest Press Machine",
    equipmentType: "machine",
    userId,
  });
  const press = await createTestExercise({
    name: "Barbell Bench Press",
    equipmentType: "barbell",
    userId,
  });
  const pullUp = await createTestExercise({
    name: "Pull-Up",
    equipmentType: "bodyweight",
    primaryMuscle: "back",
    userId,
  });
  const session = await createTestSession(meso.id, { userId, dayOfWeek: 1 });
  for (const [i, ex] of [machine, press, pullUp].entries()) {
    await createTestSessionExercise(session.id, ex.id, {
      userId,
      plannedSets: 3,
      position: i,
    });
  }
  const gym = await getTestPrisma().gym.create({
    data: { userId, name: "Downtown Gym" },
  });
  for (const [week, date] of ["2026-11-02", "2026-11-09"].entries()) {
    const { loggedSessionId } = await startOrResumeWorkout(owner, {
      sessionId: session.id,
      scheduledFor: date,
      gymId: gym.id,
    });
    const les = await getTestPrisma().loggedExercise.findMany({
      where: { loggedSessionId },
      include: { exercise: true },
    });
    for (const le of les) {
      for (const n of [1, 2, 3]) {
        const bodyweight = le.exercise.equipmentType === "bodyweight";
        await logSet(owner, {
          loggedExerciseId: le.id,
          setNumber: n,
          weightLbs: bodyweight ? null : 100 + 2.5 * week + n * 0.25,
          reps: 8 - n,
          rir: n === 3 ? 1 : null,
        });
      }
    }
    await completeWorkout(owner, { loggedSessionId });
  }
  await createGoal(owner, {
    exerciseId: press.id,
    gymId: null,
    targetWeightLbs: "225.5",
    targetReps: "5",
  });
}

/** Copy every app-written row into the rehearsal database, column by column. */
async function copyHistoryInto(target: RehearsalDb) {
  for (const table of COPY_TABLES) {
    const rows = await getTestPrisma().$queryRawUnsafe<{ row: unknown }[]>(
      `SELECT to_jsonb(t) AS row FROM "${table}" t ORDER BY t.created_at`,
    );
    for (const { row } of rows) {
      // Columns the target doesn't have yet (9y's, 9z's) are ignored.
      await target.sql(
        `INSERT INTO "${table}" SELECT * FROM jsonb_populate_record(NULL::"${table}", $1::jsonb)`,
        [JSON.stringify(row)],
      );
    }
  }
}

/** The spec's §15.1 figures. Equal before and after 9y. */
async function figures(target: RehearsalDb) {
  const [sets] = await target.sql(`
    SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
           md5(string_agg(id::text || ':' || coalesce(weight_lbs::text, '-') || ':' ||
                          reps::text || ':' || coalesce(rir::text, '-'), ',' ORDER BY id)) AS md5
      FROM "logged_sets"`);
  const [goals] = await target.sql(`
    SELECT count(*)::int AS n, sum(target_weight_lbs)::text AS sum,
           md5(string_agg(id::text || ':' || target_weight_lbs::text || ':' ||
                          target_reps::text || ':' || status::text, ',' ORDER BY id)) AS md5
      FROM "goals"`);
  const [baselines] = await target.sql(`
    SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
           md5(string_agg(id::text || ':' || weight_lbs::text, ',' ORDER BY id)) AS md5
      FROM "gym_exercise_baselines"`);
  const [profiles] = await target.sql(
    `SELECT count(*)::int AS n FROM "profiles"`,
  );
  return { sets, goals, baselines, profiles };
}

/** Every row of every copied table, minus 9y's own columns. */
async function rows(target: RehearsalDb) {
  const out: Record<string, unknown[]> = {};
  for (const table of COPY_TABLES) {
    out[table] = await target.sql(
      `SELECT (to_jsonb(t) - 'weight_kg' - 'target_weight_kg' - 'weight_unit') AS row
         FROM "${table}" t ORDER BY t.${table === "profiles" ? "user_id" : "id"}`,
    );
  }
  return out;
}

async function expectAppliedCleanly(target: RehearsalDb) {
  const [kg] = await target.sql(`
    SELECT (SELECT count(*) FROM "logged_sets" WHERE weight_kg IS NOT NULL)::int AS sets,
           (SELECT count(*) FROM "goals" WHERE target_weight_kg IS NOT NULL)::int AS goals,
           (SELECT count(*) FROM "profiles" WHERE weight_unit <> 'lb')::int AS profiles`);
  expect(kg).toEqual({ sets: 0, goals: 0, profiles: 0 });
  const checks = await target.sql(`
    SELECT conname, convalidated FROM pg_constraint
     WHERE conname IN ('logged_sets_weight_kg_check', 'goals_target_weight_kg_check')
     ORDER BY conname`);
  expect(checks).toEqual([
    { conname: "goals_target_weight_kg_check", convalidated: true },
    { conname: "logged_sets_weight_kg_check", convalidated: true },
  ]);
  const cols = await target.sql(`
    SELECT table_name, column_name, is_nullable, column_default, data_type,
           numeric_precision, numeric_scale, udt_name
      FROM information_schema.columns
     WHERE (table_name, column_name) IN (('profiles', 'weight_unit'),
                                         ('logged_sets', 'weight_kg'),
                                         ('goals', 'target_weight_kg'))
     ORDER BY table_name`);
  expect(cols).toEqual([
    {
      table_name: "goals",
      column_name: "target_weight_kg",
      is_nullable: "YES",
      column_default: null,
      data_type: "numeric",
      numeric_precision: 6,
      numeric_scale: 2,
      udt_name: "numeric",
    },
    {
      table_name: "logged_sets",
      column_name: "weight_kg",
      is_nullable: "YES",
      column_default: null,
      data_type: "numeric",
      numeric_precision: 6,
      numeric_scale: 2,
      udt_name: "numeric",
    },
    {
      table_name: "profiles",
      column_name: "weight_unit",
      is_nullable: "NO",
      column_default: "'lb'::weight_unit",
      data_type: "USER-DEFINED",
      numeric_precision: null,
      numeric_scale: null,
      udt_name: "weight_unit",
    },
  ]);
  const labels = await target.sql(
    `SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'weight_unit' ORDER BY e.enumsortorder`,
  );
  expect(labels.map((l) => l.enumlabel)).toEqual(["lb", "kg"]);
  // No table added; every touched table keeps RLS on with no policy.
  const rls = await target.sql(`
    SELECT relname, relrowsecurity AS on FROM pg_class
     WHERE relname IN ('profiles', 'logged_sets', 'goals') ORDER BY relname`);
  expect(rls).toEqual([
    { relname: "goals", on: true },
    { relname: "logged_sets", on: true },
    { relname: "profiles", on: true },
  ]);
  expect(
    await target.sql(
      `SELECT 1 FROM pg_policies WHERE tablename IN ('profiles', 'logged_sets', 'goals')`,
    ),
  ).toEqual([]);
}

describe("9y_weight_units on real-shaped history", () => {
  it("is additive only: no table, and nothing but its own three columns", () => {
    const sql = fs.readFileSync(
      path.join(WEB_ROOT, "prisma", "migrations", NINE_Y, "migration.sql"),
      "utf8",
    );
    const statements = sql
      .replace(/--.*$/gm, "")
      .split(";")
      .map((s) => s.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    expect(statements.map((s) => s.split(" ").slice(0, 4).join(" "))).toEqual([
      'CREATE TYPE "weight_unit" AS',
      'ALTER TABLE "profiles" ADD',
      'ALTER TABLE "logged_sets" ADD',
      'ALTER TABLE "logged_sets" ADD',
      'ALTER TABLE "goals" ADD',
      'ALTER TABLE "goals" ADD',
    ]);
    // No statement (comments aside) writes or removes anything.
    expect(statements.join(";")).not.toMatch(
      /\b(UPDATE|DELETE|DROP|TRUNCATE|RENAME|INSERT|POLICY|DISABLE)\b/i,
    );
    // ASCII only (the embedded Postgres runs in WIN1252).
    expect(/^[\x00-\x7F]*$/.test(sql)).toBe(true);
  });

  it.each([
    ["Production's name order (9x, 9y, then 9z)", false],
    ["overload-dev's order (9z already applied, then 9y)", true],
  ])("%s: changes no existing value", async (_label, nineZFirst) => {
    await writeHistory();
    db = await createRehearsalDatabase();
    await db.applyMigrations([...before9y(), ...(nineZFirst ? [NINE_Z] : [])]);
    await copyHistoryInto(db);
    const beforeFigures = await figures(db);
    const beforeRows = await rows(db);
    expect(beforeFigures.sets.n).toBeGreaterThan(20);
    expect(beforeFigures.goals.n).toBe(2);
    expect(beforeFigures.baselines.n).toBe(2);
    expect(beforeFigures.profiles.n).toBe(2);

    await db.applyMigrations([NINE_Y, ...(nineZFirst ? [] : [NINE_Z])]);

    expect(await figures(db)).toEqual(beforeFigures);
    const after = await rows(db);
    // 9z (applied after, in name order) adds its own profile columns.
    const strip9z = (r: Record<string, unknown[]>) => ({
      ...r,
      profiles: r.profiles.map((p) => {
        const row = { ...((p as { row: Record<string, unknown> }).row ?? {}) };
        delete row.recent_bests_visibility;
        delete row.workout_count_visibility;
        delete row.current_block_visibility;
        return row;
      }),
    });
    expect(strip9z(after)).toEqual(strip9z(beforeRows));
    await expectAppliedCleanly(db);
  });

  it("the CHECKs refuse a mismatched pair and accept the canonical one", async () => {
    await writeHistory();
    db = await createRehearsalDatabase();
    await db.applyMigrations(before9y());
    await copyHistoryInto(db);
    await db.applyMigrations([NINE_Y]);
    const [set] = await db.sql(
      `SELECT id FROM "logged_sets" WHERE weight_lbs IS NOT NULL LIMIT 1`,
    );
    const put = (lbs: string | null, kg: string | null) =>
      db!.sql(
        `UPDATE "logged_sets" SET weight_lbs = $1, weight_kg = $2 WHERE id = $3`,
        [lbs, kg, set.id],
      );
    await expect(put("220.47", "100")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await expect(put(null, "100")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await expect(put("1.00", "0")).rejects.toThrow(
      /logged_sets_weight_kg_check/,
    );
    await put("220.46", "100");
    await put("9999.99", "4535.92");
    const [goal] = await db.sql(`SELECT id FROM "goals" LIMIT 1`);
    const target = (lbs: string, kg: string | null) =>
      db!.sql(
        `UPDATE "goals" SET target_weight_lbs = $1, target_weight_kg = $2 WHERE id = $3`,
        [lbs, kg, goal.id],
      );
    await expect(target("225.01", "102.06")).rejects.toThrow(
      /goals_target_weight_kg_check/,
    );
    await target("220.46", "100");
    await target("225.50", null);
  });
});

describe("RD-C-62 / RD-E-90: the real 9y with prisma migrate", () => {
  let dir: string;

  beforeEach(() => {
    // Under the workspace's node_modules so the temporary config resolves
    // `prisma/config`; removed after each test.
    const cache = path.join(WEB_ROOT, "..", "..", "node_modules", ".cache");
    fs.mkdirSync(cache, { recursive: true });
    dir = fs.mkdtempSync(path.join(cache, "e8a-9y-"));
  });

  afterEach(() => {
    fs.rmSync(dir, { recursive: true, force: true });
  });

  function prisma(args: string[]): string {
    return execFileSync(
      "npx",
      ["prisma", ...args, "--config", path.join(dir, "prisma.config.ts")],
      {
        cwd: WEB_ROOT,
        // No DIRECT_URL or DATABASE_URL reaches the child: the config names
        // the rehearsal database itself.
        env: Object.fromEntries(
          Object.entries(process.env).filter(
            ([k]) => k !== "DIRECT_URL" && k !== "DATABASE_URL",
          ),
        ) as NodeJS.ProcessEnv,
        encoding: "utf8",
      },
    );
  }

  function writeConfig(url: string) {
    fs.writeFileSync(
      path.join(dir, "prisma.config.ts"),
      `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: ${JSON.stringify(path.join(WEB_ROOT, "prisma", "schema.prisma"))},
  migrations: { path: ${JSON.stringify(path.join(dir, "migrations"))} },
  datasource: { url: ${JSON.stringify(url)} },
});
`,
    );
  }

  const applied = async () =>
    (
      await db!.sql(
        `SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL ORDER BY started_at, migration_name`,
      )
    ).map((r) => r.migration_name as string);

  it("overload-dev's order: everything through 9z first, then the real 9y; status is clean", async () => {
    db = await createRehearsalDatabase();
    const source = path.join(WEB_ROOT, "prisma", "migrations");
    fs.cpSync(source, path.join(dir, "migrations"), { recursive: true });
    // overload-dev today: every migration but 9y.
    fs.rmSync(path.join(dir, "migrations", NINE_Y), {
      recursive: true,
      force: true,
    });
    writeConfig(db.url);
    prisma(["migrate", "deploy"]);
    const first = await applied();
    expect(first).toContain(NINE_Z);
    expect(first).not.toContain(NINE_Y);

    // This PR adds the real 9y.
    fs.cpSync(path.join(source, NINE_Y), path.join(dir, "migrations", NINE_Y), {
      recursive: true,
    });
    const output = prisma(["migrate", "deploy"]);
    expect(output).toMatch(/9y_weight_units/);
    const second = await applied();
    expect(second.slice(-1)).toEqual([NINE_Y]);
    expect(second.filter((m) => m === NINE_Y)).toHaveLength(1);
    // migrate status exits non-zero on any unapplied or failed migration.
    expect(prisma(["migrate", "status"])).toMatch(
      /Database schema is up to date/,
    );
    await expectAppliedCleanly(db);
  });

  it("a fresh database deploys every migration in name order (9x, 9y, 9z) and is clean", async () => {
    db = await createRehearsalDatabase();
    fs.cpSync(
      path.join(WEB_ROOT, "prisma", "migrations"),
      path.join(dir, "migrations"),
      { recursive: true },
    );
    writeConfig(db.url);
    prisma(["migrate", "deploy"]);
    const names = await applied();
    expect(names).toEqual(migrationNames());
    const at = (n: string) => names.indexOf(n);
    expect(at("9x_planned_added_exercises")).toBeLessThan(at(NINE_Y));
    expect(at(NINE_Y)).toBeLessThan(at(NINE_Z));
    expect(prisma(["migrate", "status"])).toMatch(
      /Database schema is up to date/,
    );
    await expectAppliedCleanly(db);
  });
});
