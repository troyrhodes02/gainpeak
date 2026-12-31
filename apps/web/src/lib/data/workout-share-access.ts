import "server-only";
import { normalizeShareCode } from "@overload/shared/sharing/code";
import type { WorkoutShareKindValue } from "@overload/shared/enums";
import type { Account } from "./account";
import type { AccountDb } from "./account-db";

/**
 * Friends & Workout Sharing (Pitch 27 spec §7.2): THE ONLY code that reads
 * another account's row. A recipient resolves a share code to the share's
 * frozen snapshot and nothing else.
 *
 * Why raw SQL here: the account-scoped client ANDs the acting userId into
 * every read, which is exactly right everywhere else and exactly what a
 * recipient must bypass for this one row. So the bypass is explicit, lives in
 * src/lib/data (the static guards allow raw SQL only here), and is narrow:
 *
 *  - lookup by the full 20-symbol code only (a malformed code never queries),
 *    through the unique index — no listing, prefix, or id lookup;
 *  - the columns returned are the snapshot and its liveness (against the
 *    application clock, like every other expiry check). The sender's
 *    user_id, the source session ids, and every timestamp stay in the
 *    database; `isOwn` is computed in SQL against the ACTING account;
 *  - with `lock`, `FOR SHARE` inside the recipient's transaction, so a
 *    revoke (an UPDATE on the same row) waits for an import already running
 *    and an import starting after a revoke sees it (spec §5).
 *
 * Launch readiness (GAIN-377): the owner must be active and neither account
 * may have blocked the other, or the code reads as missing.
 *
 * tests/unit/account-isolation-guards.test.ts pins this module as the only
 * reader of workout_shares outside the scoped client.
 */

export type ResolvedShare = {
  id: string;
  kind: WorkoutShareKindValue;
  title: string;
  /** Unvalidated JSON; parse with parseShareSnapshot before use. */
  snapshot: unknown;
  /** Not revoked and not expired (by the application clock). */
  live: boolean;
  /** The acting account created it. */
  isOwn: boolean;
};

type Row = {
  id: string;
  kind: WorkoutShareKindValue;
  title: string;
  snapshot: unknown;
  live: boolean;
  isOwn: boolean;
};

export async function readShareByCode(
  account: Account,
  rawCode: string,
  options: { db?: AccountDb; lock?: boolean } = {},
): Promise<ResolvedShare | null> {
  const code = normalizeShareCode(rawCode);
  if (!code) return null;
  const db = options.db ?? account.db;
  // The application clock, sent as a parameter like every timestamp the app
  // writes, so liveness agrees with the sender's list (and is independent of
  // the database session's time zone).
  const now = new Date();
  const rows = options.lock
    ? await db.$queryRaw<Row[]>`
        SELECT "id", "kind"::text AS "kind", "title", "snapshot",
          ("revoked_at" IS NULL AND "expires_at" > ${now}) AS "live",
          ("user_id" = ${account.userId}::uuid) AS "isOwn"
        FROM "workout_shares" WHERE "code" = ${code}
        FOR SHARE`
    : await db.$queryRaw<Row[]>`
        SELECT "id", "kind"::text AS "kind", "title", "snapshot",
          ("revoked_at" IS NULL AND "expires_at" > ${now}) AS "live",
          ("user_id" = ${account.userId}::uuid) AS "isOwn"
        FROM "workout_shares" WHERE "code" = ${code}`;
  const row = rows[0];
  if (!row) return null;
  // Launch readiness (GAIN-377): a share whose owner is suspended, or that
  // the viewer and the owner have blocked either way, is answered exactly
  // like a missing code (no different message, nothing detectable). Checked
  // in its own statement after the read, so the lock statement (and its
  // ordering against a concurrent revoke) is unchanged.
  if (!row.isOwn && !(await ownerVisible(db, row.id, account.userId))) {
    return null;
  }
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    snapshot: row.snapshot,
    live: row.live,
    isOwn: row.isOwn,
  };
}

/** Whether a share's owner is active and unblocked either way: a boolean only. */
async function ownerVisible(
  db: AccountDb,
  shareId: string,
  me: string,
): Promise<boolean> {
  const rows = await db.$queryRaw<{ ok: boolean }[]>`
    SELECT (o."status"::text = 'active' AND b1."user_id" IS NULL AND b2."user_id" IS NULL) AS "ok"
    FROM "workout_shares" s
    JOIN "profiles" o ON o."user_id" = s."user_id"
    LEFT JOIN "user_blocks" b1
      ON b1."user_id" = s."user_id" AND b1."blocked_user_id" = ${me}::uuid
    LEFT JOIN "user_blocks" b2
      ON b2."user_id" = ${me}::uuid AND b2."blocked_user_id" = s."user_id"
    WHERE s."id" = ${shareId}::uuid`;
  return rows[0]?.ok === true;
}

/**
 * Launch readiness (GAIN-377): the owner of a share the acting account can
 * see, for the reports module ONLY (a guard pins the caller). The owner id
 * never leaves the server. The viewer's own share and a share it can't see
 * (missing, blocked, owner suspended) are null.
 */
export async function shareOwnerForReport(
  account: Account,
  rawCode: string,
): Promise<{
  ownerId: string;
  code: string;
  kind: WorkoutShareKindValue;
  title: string;
  snapshot: unknown;
} | null> {
  const code = normalizeShareCode(rawCode);
  if (!code) return null;
  const visible = await readShareByCode(account, code);
  if (!visible || visible.isOwn) return null;
  const rows = await account.db.$queryRaw<{ ownerId: string }[]>`
    SELECT "user_id"::text AS "ownerId" FROM "workout_shares" WHERE "id" = ${visible.id}::uuid`;
  const ownerId = rows[0]?.ownerId;
  if (!ownerId) return null;
  return {
    ownerId,
    code,
    kind: visible.kind,
    title: visible.title,
    snapshot: visible.snapshot,
  };
}
