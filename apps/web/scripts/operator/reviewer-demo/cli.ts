/**
 * Reviewer demo history CLI (Launch readiness GAIN-380, owner decision R-7).
 * Operator tooling; a human runs it. Create-only, on ONE named account.
 *
 *   npx tsx --require ./scripts/demo/server-only-shim.cjs \
 *     scripts/operator/reviewer-demo/cli.ts \
 *     --email <reviewer email> --confirm-user <uuid> --confirm-ref <ref> \
 *     [--production] [--execute]
 *
 * DRY RUN by default: prints the target, the account (id and masked email)
 * and every workout and set it would create. Before ANY connection the
 * target-identity guard (../target-identity.ts) identifies the project from
 * DATABASE_URL / DIRECT_URL / NEXT_PUBLIC_SUPABASE_URL; a hosted project needs
 * --confirm-ref <its ref> plus its identity marker, and PRODUCTION also needs
 * --production. The account is named by email AND id, and both must match.
 * A suspended account, one without exactly one active block, or one holding
 * other training history is refused. Writes happen in one transaction, and
 * the counts of every other account's training rows are compared before and
 * after.
 */
import "dotenv/config";
import {
  CONFIRM_HOST_RETIRED,
  TargetRefused,
  assertOperatorTarget,
  describeTarget,
  verifyTargetMarker,
  type VerifiedTarget,
} from "../target-identity";
import { resolveAccountByEmail } from "../resolve-account";

const VALUE_FLAGS = new Set(["--email", "--confirm-user", "--confirm-ref"]);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

export function parseArgs(argv: string[]) {
  const values: Record<string, string> = {};
  let execute = false;
  let production = false;
  const unexpected: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--execute") execute = true;
    else if (arg === "--production") production = true;
    else if (VALUE_FLAGS.has(arg) && i + 1 < argv.length)
      values[arg] = argv[++i];
    else unexpected.push(arg);
  }
  return {
    email: values["--email"],
    confirmUser: values["--confirm-user"],
    confirmRef: values["--confirm-ref"],
    production,
    execute,
    unexpected,
  };
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}…@${domain ?? ""}`;
}

const OTHER_ROWS_SQL = `
  SELECT
    (SELECT count(*) FROM logged_sessions WHERE user_id <> $1::uuid)::int AS "sessions",
    (SELECT count(*) FROM logged_sets WHERE user_id <> $1::uuid)::int AS "sets",
    (SELECT count(*) FROM goals WHERE user_id <> $1::uuid)::int AS "goals",
    (SELECT count(*) FROM gyms WHERE user_id <> $1::uuid)::int AS "gyms",
    (SELECT count(*) FROM mesocycles WHERE user_id <> $1::uuid)::int AS "blocks"`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.unexpected.includes("--confirm-host")) fail(CONFIRM_HOST_RETIRED);
  if (args.unexpected.length > 0)
    fail(`Unexpected argument(s): ${args.unexpected.join(" ")}`);
  if (!args.email || !args.confirmUser)
    fail("Name the account with --email and --confirm-user <uuid>.");

  let target: VerifiedTarget;
  try {
    target = assertOperatorTarget({
      env: process.env,
      uses: ["DATABASE_URL"],
      confirmRef: args.confirmRef,
      production: "explicit-opt-in",
      productionOptIn: args.production,
    });
  } catch (error) {
    if (error instanceof TargetRefused) fail(error.message);
    throw error;
  }

  const [{ PrismaClient }, { PrismaPg }] = await Promise.all([
    import("@prisma/client"),
    import("@prisma/adapter-pg"),
  ]);
  const { accountFor } = await import("@/lib/data/operator");
  const { todayIso } = await import("@overload/shared/plan/calendar");
  const {
    executeReviewerSeed,
    formatReviewerInspection,
    inspectReviewerTarget,
  } = await import("./seed");

  const base = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  try {
    await verifyTargetMarker(target, (sql) => base.$queryRawUnsafe(sql));
    const resolved = await resolveAccountByEmail(base, args.email);
    if ("error" in resolved) fail(resolved.error);
    if (resolved.account.userId !== args.confirmUser)
      fail(
        "--confirm-user does not match the account with that email. Nothing read.",
      );
    const userId = resolved.account.userId;
    const status = await base.profile.findUnique({
      where: { userId },
      select: { status: true },
    });
    if (status?.status !== "active")
      fail("The account isn't active. Nothing read.");

    const account = await accountFor(userId, base);
    const today = todayIso(account.timeZone);
    const inspection = await inspectReviewerTarget(account, today);
    console.log(
      `GainPeak reviewer demo history — ${args.execute ? "EXECUTE" : "DRY RUN (no changes)"}`,
    );
    console.log(`  target:   ${describeTarget(target)}`);
    console.log(`  account:  ${userId} (${maskEmail(resolved.account.email)})`);
    console.log(`  today:    ${today} (${account.timeZone})`);
    console.log(formatReviewerInspection(inspection));

    if (!args.execute) {
      console.log("\nNothing written. Re-run with --execute to create it.");
      return;
    }
    if (inspection.state === "seeded") {
      console.log("\nAlready holds this history. Nothing written.");
      return;
    }
    if (inspection.state === "conflict") fail("\nREFUSED. Nothing written.");

    const before = await base.$queryRawUnsafe<Record<string, number>[]>(
      OTHER_ROWS_SQL,
      userId,
    );
    const result = await executeReviewerSeed(account, inspection);
    const after = await base.$queryRawUnsafe<Record<string, number>[]>(
      OTHER_ROWS_SQL,
      userId,
    );
    const unchanged = JSON.stringify(before[0]) === JSON.stringify(after[0]);
    console.log(
      `\nCreated in one transaction: ${result.workouts} workouts, ${result.sets} sets, ${result.goal ? "1 goal" : "no goal"}${result.gymCreated ? ", 1 gym" : ""}.`,
    );
    console.log(
      `Other accounts' rows: ${unchanged ? "unchanged" : "CHANGED — investigate"} ${JSON.stringify(after[0])}`,
    );
    if (!unchanged) process.exitCode = 1;
  } catch (error) {
    if (error instanceof TargetRefused) fail(`\n${error.message}`);
    throw error;
  } finally {
    await base.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
