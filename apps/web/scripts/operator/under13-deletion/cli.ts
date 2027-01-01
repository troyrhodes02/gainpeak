/**
 * Named under-13 account deletion (Launch readiness GAIN-383; runbook §3).
 * Operator tooling; a human runs it, for ONE account at a time. There is no
 * bulk, list or automatic form.
 *
 *   npx tsx --require ./scripts/demo/server-only-shim.cjs \
 *     scripts/operator/under13-deletion/cli.ts \
 *     --email <account email> --confirm-user <uuid> --actor <your admin uuid> \
 *     --confirm-ref <ref> [--production] \
 *     [--execute --confirm-determined-at <ISO time from the dry run>]
 *
 * DRY RUN by default: prints the target project, the account (id and masked
 * email), its status, the age-check time and what deletion would remove
 * (counts only). It refuses exactly as the deletion would.
 *
 * Before ANY connection the target-identity guard (../target-identity.ts)
 * identifies the project from DATABASE_URL and NEXT_PUBLIC_SUPABASE_URL (both
 * required and in agreement, so the auth identity removed is in the same
 * project as the rows); a hosted project needs --confirm-ref <its ref> and its
 * identity marker, and PRODUCTION also needs --production.
 *
 * The account is named by email AND id, and both must match. --actor must be
 * on OVERLOAD_ADMIN_USER_IDS in this shell. --execute also needs
 * --confirm-determined-at, copied from the dry run: it proves the dry run was
 * read for this account in this state. Deletion itself is the deletion
 * module's (cancel any subscription first, then one transaction, then the
 * Storage objects and the auth identity), followed by one audit entry. Other
 * accounts' training rows are counted before and after.
 *
 * Nothing here prints a name, an email in full, a connection string or a key.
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

const VALUE_FLAGS = new Set([
  "--email",
  "--confirm-user",
  "--confirm-ref",
  "--actor",
  "--confirm-determined-at",
]);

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
    actor: values["--actor"],
    confirmDeterminedAt: values["--confirm-determined-at"],
    production,
    execute,
    unexpected,
  };
}

export type ParsedArgs = ReturnType<typeof parseArgs>;

/** Argument problems, before anything connects. Null when usable. */
export function argumentProblem(args: ParsedArgs): string | null {
  if (args.unexpected.includes("--confirm-host")) return CONFIRM_HOST_RETIRED;
  if (args.unexpected.length > 0)
    return `Unexpected argument(s): ${args.unexpected.join(" ")}`;
  if (!args.email || !args.confirmUser)
    return "Name the account with --email and --confirm-user <uuid>.";
  if (!args.actor)
    return "Name yourself with --actor <your admin user id> (it must be on OVERLOAD_ADMIN_USER_IDS).";
  if (args.execute && !args.confirmDeterminedAt)
    return "--execute needs --confirm-determined-at <the age-check time the dry run printed>.";
  if (!args.execute && args.confirmDeterminedAt)
    return "--confirm-determined-at is only used with --execute. Run the dry run first.";
  return null;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  return `${local.slice(0, 2)}…@${domain ?? ""}`;
}

const OTHER_ROWS_SQL = `
  SELECT
    (SELECT count(*) FROM profiles WHERE user_id <> $1::uuid)::int AS "accounts",
    (SELECT count(*) FROM logged_sessions WHERE user_id <> $1::uuid)::int AS "sessions",
    (SELECT count(*) FROM logged_sets WHERE user_id <> $1::uuid)::int AS "sets",
    (SELECT count(*) FROM goals WHERE user_id <> $1::uuid)::int AS "goals",
    (SELECT count(*) FROM gyms WHERE user_id <> $1::uuid)::int AS "gyms",
    (SELECT count(*) FROM mesocycles WHERE user_id <> $1::uuid)::int AS "blocks"`;

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const problem = argumentProblem(args);
  if (problem) fail(problem);

  let target: VerifiedTarget;
  try {
    target = assertOperatorTarget({
      env: process.env,
      uses: ["DATABASE_URL", "NEXT_PUBLIC_SUPABASE_URL"],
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
  const { adminActorFor } = await import("@/lib/data/admin/identity");
  const { deleteAuthUser } = await import("@/lib/supabase/admin");
  const {
    deleteUnder13Account,
    inspectUnder13Account,
    Under13DeletionRefused,
  } = await import("@/lib/data/admin/under13-deletion");

  let actor;
  try {
    actor = adminActorFor(args.actor!, "UTC");
  } catch {
    fail(
      "--actor is not on OVERLOAD_ADMIN_USER_IDS in this shell. Nothing read.",
    );
  }

  const base = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
  });
  try {
    await verifyTargetMarker(target, (sql) => base.$queryRawUnsafe(sql));
    const resolved = await resolveAccountByEmail(base, args.email!);
    if ("error" in resolved) fail(resolved.error);
    if (resolved.account.userId !== args.confirmUser)
      fail(
        "--confirm-user does not match the account with that email. Nothing read.",
      );
    const userId = resolved.account.userId;
    const account = await accountFor(userId, base);

    console.log(
      `GainPeak under-13 account deletion — ${args.execute ? "EXECUTE" : "DRY RUN (no changes)"}`,
    );
    console.log(`  target:   ${describeTarget(target)}`);
    console.log(`  account:  ${userId} (${maskEmail(resolved.account.email)})`);

    const inspection = await inspectUnder13Account(actor, account);
    const inv = inspection.inventory;
    console.log(`  status:   ${inspection.status}`);
    console.log(`  age check: under 13, recorded ${inspection.determinedAt}`);
    console.log(
      `  would delete: ${inv.mesocycles} blocks, ${inv.loggedSessions} workouts, ${inv.loggedSets} sets, ${inv.goals} goals, ${inv.gyms} gyms, ${inv.customExercises} custom exercises, ${inv.cardioLogs} cardio logs, plus the profile, social rows, feedback, acceptance records, Storage objects and the sign-in identity (deletion module).`,
    );

    if (!args.execute) {
      console.log(
        `\nNothing deleted. To delete this one account, re-run the same command with:\n  --execute --confirm-determined-at ${inspection.determinedAt}`,
      );
      return;
    }

    const before = await base.$queryRawUnsafe<Record<string, number>[]>(
      OTHER_ROWS_SQL,
      userId,
    );
    const result = await deleteUnder13Account(
      actor,
      account,
      args.confirmDeterminedAt!,
      { deleteAuthUser },
    );
    const after = await base.$queryRawUnsafe<Record<string, number>[]>(
      OTHER_ROWS_SQL,
      userId,
    );
    const unchanged = JSON.stringify(before[0]) === JSON.stringify(after[0]);
    const total = Object.values(result.deleted).reduce((a, b) => a + b, 0);
    console.log(`\nDeleted ${total} rows in one transaction.`);
    console.log(
      `  sign-in identity: ${result.identityRemoved ? "removed" : `NOT removed — the data is already gone; remove auth user ${userId} in the Supabase dashboard (Authentication → Users)`}`,
    );
    console.log(
      `  audit entry: ${result.audited ? "written" : `NOT written — record it: account ${userId}, account_deleted_under_13`}`,
    );
    console.log(
      `  other accounts' rows: ${unchanged ? "unchanged" : "CHANGED — investigate"} ${JSON.stringify(after[0])}`,
    );
    if (!unchanged || !result.audited || !result.identityRemoved)
      process.exitCode = 1;
  } catch (error) {
    if (error instanceof TargetRefused) fail(`\n${error.message}`);
    if (error instanceof Under13DeletionRefused)
      fail(`\nREFUSED: ${error.message} Nothing deleted.`);
    if (
      error instanceof Error &&
      error.name === "SubscriptionCancellationError"
    )
      fail(
        "\nREFUSED: the account's subscription could not be canceled in Stripe (or Stripe isn't configured in this shell while the mirror shows one). Nothing deleted.",
      );
    throw error;
  } finally {
    await base.$disconnect();
  }
}

if (require.main === module) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.name : "unknown error");
    process.exit(1);
  });
}
