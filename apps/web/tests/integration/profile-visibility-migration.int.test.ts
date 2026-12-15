import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import {
  createRehearsalDatabase,
  migrationNames,
  migrationsUpTo,
  type RehearsalDb,
} from "./support/rehearsal";

/**
 * Overload 2.0 C (spec §6.1, §14.5; RD-C-13, RD-C-14, RD-C-60, RD-C-62):
 * migration 9z_profile_visibility, rehearsed in separate throwaway databases
 * inside the embedded test Postgres (never Supabase).
 *
 *  - every existing profile reads `only_me` in all three columns; no other
 *    value of any profile changes, `privacy_chosen_at` included;
 *  - the columns are NOT NULL with the `only_me` default, of the new enum;
 *  - `profiles` keeps RLS enabled with no policy;
 *  - RD-C-62: with 9z applied ahead of the reserved 9y (A4c), a later-added
 *    9y is applied by `prisma migrate deploy`, and `prisma migrate status`
 *    then reports the history clean. The CLI runs against the rehearsal
 *    database only, with a temporary config naming it explicitly (no .env is
 *    read), and a copy of the migrations folder.
 */

const WEB_ROOT = path.resolve(__dirname, "..", "..");

let db: RehearsalDb;

afterEach(async () => {
  await db?.drop();
});

async function addProfile(chosenAt: string | null): Promise<string> {
  const id = randomUUID();
  await db.sql(
    `INSERT INTO "profiles" ("user_id", "time_zone", "updated_at", "username", "discoverable", "privacy_chosen_at")
     VALUES ($1, 'America/Chicago', now(), $2, true, $3)`,
    [id, `u_${id.slice(0, 8)}`, chosenAt],
  );
  return id;
}

async function profiles() {
  return db.sql(
    `SELECT to_jsonb(p) AS row FROM "profiles" p ORDER BY p."user_id"`,
  );
}

describe("9z_profile_visibility", () => {
  beforeEach(async () => {
    db = await createRehearsalDatabase();
    await db.applyMigrations(migrationsUpTo("9x_planned_added_exercises"));
  });

  it("gives every existing profile only_me in all three, and changes nothing else", async () => {
    await addProfile(null);
    await addProfile("2026-11-29T10:00:00Z");
    const before = await profiles();
    await db.applyMigrations(["9z_profile_visibility"]);
    const after = await profiles();
    expect(after).toHaveLength(2);
    for (const r of after) {
      const row = r.row as Record<string, unknown>;
      expect([
        row.recent_bests_visibility,
        row.workout_count_visibility,
        row.current_block_visibility,
      ]).toEqual(["only_me", "only_me", "only_me"]);
    }
    const without = after.map((r) => {
      const copy = { ...(r.row as Record<string, unknown>) };
      delete copy.recent_bests_visibility;
      delete copy.workout_count_visibility;
      delete copy.current_block_visibility;
      return { row: copy };
    });
    // privacy_chosen_at (RD-C-60) and every other column are untouched.
    expect(without).toEqual(before);
  });

  it("adds three NOT NULL columns of the new enum with the only_me default", async () => {
    await db.applyMigrations(["9z_profile_visibility"]);
    const cols = await db.sql(
      `SELECT column_name, is_nullable, column_default, udt_name
         FROM information_schema.columns
        WHERE table_name = 'profiles' AND column_name LIKE '%_visibility'
        ORDER BY column_name`,
    );
    expect(cols).toEqual(
      [
        "current_block_visibility",
        "recent_bests_visibility",
        "workout_count_visibility",
      ].map((column_name) => ({
        column_name,
        is_nullable: "NO",
        column_default: `'only_me'::"ProfileVisibility"`,
        udt_name: "ProfileVisibility",
      })),
    );
    const labels = await db.sql(
      `SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid
        WHERE t.typname = 'ProfileVisibility' ORDER BY e.enumsortorder`,
    );
    expect(labels.map((l) => l.enumlabel)).toEqual(["only_me", "friends"]);
    // A new profile gets the default.
    const id = await addProfile(null);
    const [row] = await db.sql(
      `SELECT recent_bests_visibility AS a, workout_count_visibility AS b, current_block_visibility AS c
         FROM "profiles" WHERE user_id = $1`,
      [id],
    );
    expect(row).toEqual({ a: "only_me", b: "only_me", c: "only_me" });
    // Nothing beyond the two values is accepted.
    await expect(
      db.sql(
        `UPDATE "profiles" SET recent_bests_visibility = 'public' WHERE user_id = $1`,
        [id],
      ),
    ).rejects.toThrow(/invalid input value for enum/);
  });

  it("leaves profiles with row-level security enabled and no policy", async () => {
    await db.applyMigrations(["9z_profile_visibility"]);
    const [rls] = await db.sql(
      `SELECT relrowsecurity AS on FROM pg_class WHERE relname = 'profiles'`,
    );
    expect(rls.on).toBe(true);
    expect(
      await db.sql(`SELECT 1 FROM pg_policies WHERE tablename = 'profiles'`),
    ).toEqual([]);
  });
});

describe("RD-C-62: 9z applied before a later-added 9y", () => {
  let dir: string;

  beforeEach(async () => {
    db = await createRehearsalDatabase();
    // Under the workspace's node_modules so the temporary config resolves
    // `prisma/config`; removed after each test.
    const cache = path.join(WEB_ROOT, "..", "..", "node_modules", ".cache");
    fs.mkdirSync(cache, { recursive: true });
    dir = fs.mkdtempSync(path.join(cache, "o2c-rd-c-62-"));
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

  it("migrate deploy applies the later 9y, and migrate status is clean", async () => {
    fs.mkdirSync(path.join(dir, "migrations"), { recursive: true });
    fs.cpSync(
      path.join(WEB_ROOT, "prisma", "migrations"),
      path.join(dir, "migrations"),
      { recursive: true },
    );
    expect(migrationNames()).not.toContain("9y_weight_units");
    fs.writeFileSync(
      path.join(dir, "prisma.config.ts"),
      `import { defineConfig } from "prisma/config";
export default defineConfig({
  schema: ${JSON.stringify(path.join(WEB_ROOT, "prisma", "schema.prisma"))},
  migrations: { path: ${JSON.stringify(path.join(dir, "migrations"))} },
  datasource: { url: ${JSON.stringify(db.url)} },
});
`,
    );
    // overload-dev's state after this PR's gate: everything through 9z.
    prisma(["migrate", "deploy"]);
    const applied = async () =>
      (
        await db.sql(
          `SELECT migration_name FROM "_prisma_migrations" WHERE finished_at IS NOT NULL ORDER BY migration_name`,
        )
      ).map((r) => r.migration_name);
    expect(await applied()).toContain("9z_profile_visibility");

    // A4c later adds 9y (a stand-in: additive and deny-all, like 9y will be).
    fs.mkdirSync(path.join(dir, "migrations", "9y_weight_units"));
    fs.writeFileSync(
      path.join(dir, "migrations", "9y_weight_units", "migration.sql"),
      `CREATE TABLE "o2c_rehearsal_9y" ("id" INTEGER PRIMARY KEY);
ALTER TABLE "o2c_rehearsal_9y" ENABLE ROW LEVEL SECURITY;
`,
    );
    prisma(["migrate", "deploy"]);
    expect(await applied()).toContain("9y_weight_units");
    expect(await db.sql(`SELECT 1 FROM "o2c_rehearsal_9y"`)).toEqual([]);
    // migrate status exits non-zero on any unapplied or failed migration.
    expect(prisma(["migrate", "status"])).toMatch(
      /Database schema is up to date/,
    );
  });
});
