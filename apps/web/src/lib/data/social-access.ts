import "server-only";
import { randomUUID } from "node:crypto";
import type {
  IncomingSharePolicyValue,
  ShareInvitationStatusValue,
  WorkoutShareKindValue,
} from "@overload/shared/enums";
import { PEOPLE_RESULTS_MAX } from "@overload/shared/social/limits";
import type { RelationshipValue } from "@overload/shared/social/copy";
import type { ShowcaseDto } from "@overload/shared/contracts/visibility";
import {
  projectShowcase,
  SHOWCASE_CATEGORIES,
  type ShowcaseCategory,
} from "@overload/shared/profile/showcase";
import { usernameParam } from "@overload/shared/social/validate";
import {
  pageMeta,
  pageOffset,
  type PageMeta,
} from "@overload/shared/pagination/pager";
import { showcaseFacts } from "@/lib/profile/showcase";
import type { Account } from "./account";
import type { AccountDb } from "./account-db";
import { ownerReadScope } from "./owner-read-scope";

/**
 * Pitch 27B — the ONLY code that reads another account's profile fields or
 * touches the rows two accounts share: `friendships` (un-owned, one row per
 * pair), the other side of `user_blocks`, and the other side of
 * `share_invitations` (spec §4, RD-23). Like 27A's workout-share-access.ts it
 * runs raw SQL on the ACTING account's scoped client or transaction, so a
 * caller composes it into one transaction with scoped writes.
 *
 * Rules every function keeps:
 * - The acting account is `account.userId`, from the session or bearer. A
 *   username only selects a TARGET; it never names the actor.
 * - It never reads training content: profiles' public fields (username,
 *   display name, bio) and privacy choices only, plus relationship rows and
 *   invitation snapshots addressed to the actor.
 * - User ids stay here. Callers get `PersonRef` (opaque, server-only) or plain
 *   rows; nothing serializes a user id (spec §10).
 * - Timestamps are the application clock, sent as parameters (27A: the test
 *   database's session time zone must not shift them).
 */

export type PersonRef = {
  /** The person's account id. Server-only; never serialized. */
  readonly personId: string;
  readonly username: string;
  readonly displayName: string | null;
};

export type PersonView = PersonRef & {
  bio: string | null;
  relationship: RelationshipValue;
  /** The actor may send this person a workout now (RD-6, RD-22). */
  canSend: boolean;
  /** Visible but their setting refuses the actor (named, RD-29). */
  policyRefuses: boolean;
};

type FriendStatus = "pending" | "accepted" | null;

function pair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}

function relationshipOf(
  me: string,
  row: { fstatus: FriendStatus; requestedBy: string | null; iBlocked: boolean },
): RelationshipValue {
  if (row.iBlocked) return "blocked";
  if (row.fstatus === "accepted") return "friends";
  if (row.fstatus === "pending")
    return row.requestedBy === me ? "outgoing" : "incoming";
  return "none";
}

/**
 * Whether `from` may send `to` a workout (spec §5): `to` is visible to
 * `from`, no block either way, and `to`'s setting allows `from`. Pure, so the
 * single-person and list queries decide identically.
 */
export function eligibleToSend(row: {
  toActive: boolean;
  toHasUsername: boolean;
  toDiscoverable: boolean;
  toPolicy: IncomingSharePolicyValue;
  fstatus: FriendStatus;
  blockedEither: boolean;
}): { visible: boolean; allowed: boolean } {
  const visible =
    row.toActive &&
    row.toHasUsername &&
    !row.blockedEither &&
    (row.toDiscoverable || row.fstatus !== null);
  const allowed =
    visible &&
    (row.toPolicy === "anyone" ||
      (row.toPolicy === "friends" && row.fstatus === "accepted"));
  return { visible, allowed };
}

type ProfileRow = {
  userId: string;
  username: string | null;
  displayName: string | null;
  bio: string | null;
  discoverable: boolean;
  policy: IncomingSharePolicyValue;
  active: boolean;
  fstatus: FriendStatus;
  requestedBy: string | null;
  iBlocked: boolean;
  blockedMe: boolean;
  /** They sent the actor an invitation (review B1: so the actor can block them). */
  sentMe: boolean;
};

async function profileRow(
  db: AccountDb,
  me: string,
  username: string,
): Promise<ProfileRow | null> {
  const rows = await db.$queryRaw<ProfileRow[]>`
    SELECT p."user_id"::text AS "userId", p."username", p."display_name" AS "displayName",
      p."bio", p."discoverable", p."incoming_shares"::text AS "policy",
      (p."status"::text = 'active') AS "active",
      f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
      EXISTS (SELECT 1 FROM "user_blocks" b WHERE b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id") AS "iBlocked",
      EXISTS (SELECT 1 FROM "user_blocks" b WHERE b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid) AS "blockedMe",
      EXISTS (SELECT 1 FROM "share_invitations" i WHERE i."user_id" = p."user_id" AND i."recipient_id" = ${me}::uuid) AS "sentMe"
    FROM "profiles" p
    LEFT JOIN "friendships" f
      ON f."user_low" = LEAST(p."user_id", ${me}::uuid) AND f."user_high" = GREATEST(p."user_id", ${me}::uuid)
    WHERE p."username" = ${username}`;
  return rows[0] ?? null;
}

/**
 * The person behind a username as the actor may see them, or null when they
 * may not (RD-29: missing, hidden, suspended, and blocking accounts are all
 * null). The actor's own username resolves to "self".
 */
export async function resolvePerson(
  account: Account,
  username: string,
  options: { db?: AccountDb } = {},
): Promise<PersonView | null> {
  const db = options.db ?? account.db;
  const me = account.userId;
  const row = await profileRow(db, me, username);
  if (!row || !row.username) return null;
  if (row.userId === me) {
    return {
      personId: me,
      username: row.username,
      displayName: row.displayName,
      bio: row.bio,
      relationship: "self",
      canSend: false,
      policyRefuses: false,
    };
  }
  // Overload 2.0 C (RD-C-22, B RD-B-95): the actor's own block is answered
  // first, whatever the other account's status, blocks or search setting, so
  // Blocked accounts and the profile always agree. No bio in this state, so
  // nothing differs between "they did nothing" and "they blocked back" or
  // "they were suspended".
  if (row.iBlocked) {
    return {
      personId: row.userId,
      username: row.username,
      displayName: row.displayName,
      bio: null,
      relationship: "blocked",
      canSend: false,
      policyRefuses: false,
    };
  }
  if (!row.active || row.blockedMe) return null;
  // Someone who already sent the actor something is related (review B1):
  // their invitation named them, so the actor can always open and block them.
  const related = row.fstatus !== null || row.sentMe;
  if (!row.discoverable && !related) return null;
  const { allowed } = eligibleToSend({
    toActive: row.active,
    toHasUsername: true,
    toDiscoverable: row.discoverable,
    toPolicy: row.policy,
    fstatus: row.fstatus,
    blockedEither: row.iBlocked || row.blockedMe,
  });
  return {
    personId: row.userId,
    username: row.username,
    displayName: row.displayName,
    bio: row.bio,
    relationship: relationshipOf(me, row),
    canSend: allowed,
    policyRefuses: !allowed && !row.iBlocked,
  };
}

/* ------------------------------------------------------------ showcase */

type GrantRow = {
  recentBests: string;
  workoutCount: string;
  currentBlock: string;
  timeZone: string;
};

/**
 * Overload 2.0 C (spec §8.4 step 3): the showcase grant for one viewer and
 * one owner, from `profiles`, `friendships` and `user_blocks` only. A row
 * exists exactly when the owner is active with a username, the viewer is
 * active, an ACCEPTED friendship joins them, and no block stands either way;
 * it carries the owner's three visibility choices and time zone, nothing else.
 */
async function grantRow(
  db: AccountDb,
  me: string,
  owner: string,
): Promise<GrantRow | null> {
  const rows = await db.$queryRaw<GrantRow[]>`
    SELECT o."recent_bests_visibility"::text AS "recentBests",
      o."workout_count_visibility"::text AS "workoutCount",
      o."current_block_visibility"::text AS "currentBlock",
      o."time_zone" AS "timeZone"
    FROM "profiles" o
    JOIN "profiles" v ON v."user_id" = ${me}::uuid
    JOIN "friendships" f
      ON f."user_low" = LEAST(o."user_id", v."user_id") AND f."user_high" = GREATEST(o."user_id", v."user_id")
    WHERE o."user_id" = ${owner}::uuid AND o."user_id" <> v."user_id"
      AND o."status"::text = 'active' AND o."username" IS NOT NULL
      AND v."status"::text = 'active' AND v."username" IS NOT NULL
      AND f."status"::text = 'accepted'
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = v."user_id" AND b."blocked_user_id" = o."user_id")
           OR (b."user_id" = o."user_id" AND b."blocked_user_id" = v."user_id"))`;
  return rows[0] ?? null;
}

/** The viewer's own row is active (not suspended). */
async function viewerIsActive(db: AccountDb, me: string): Promise<boolean> {
  const rows = await db.$queryRaw<{ ok: boolean }[]>`
    SELECT (v."status"::text = 'active') AS "ok"
    FROM "profiles" v WHERE v."user_id" = ${me}::uuid`;
  return rows[0]?.ok === true;
}

/** The categories a grant row shows to friends. */
function grantedCategories(row: GrantRow | null): Set<ShowcaseCategory> {
  if (!row) return new Set();
  const value: Record<ShowcaseCategory, string> = {
    recent_bests: row.recentBests,
    workout_count: row.workoutCount,
    current_block: row.currentBlock,
  };
  return new Set(SHOWCASE_CATEGORIES.filter((c) => value[c] === "friends"));
}

/**
 * Overload 2.0 C (spec §8.4; README OD-16, RD-9; RD-C-17, RD-C-53, RD-C-59):
 * what `username` shows the actor, or null when the actor may not see that
 * person at all (null exactly when `resolvePerson` is null, so a caller
 * answers not_found identically). `{}` for every relationship but accepted
 * friends, and for a friend who shows nothing.
 *
 * The ONLY code that decides whether one account may receive another's
 * showcase. The grant is checked before the owner's facts are read and again
 * after; the facts are read only by `showcaseFacts`, through a read-only
 * scope for the owner (`ownerReadScope`), and projected through a key
 * allowlist. No path that answers null or `{}` here builds a scope or reads a
 * training table (RD-C-52). No plan is resolved for either account (RD-C-18).
 */
export async function friendShowcase(
  account: Account,
  username: string,
): Promise<ShowcaseDto | null> {
  // The same normalization getProfile applies, so the two agree on every
  // username, malformed ones included.
  const name = usernameParam(username);
  if (!name) return null;
  // A suspended viewer is refused before anything is resolved (review N5):
  // every route already refuses it (403); the library answers not found.
  // (A viewer without a username still resolves people as GET /people does,
  // so the two 404s stay identical; the grant below requires a username.)
  if (!(await viewerIsActive(account.db, account.userId))) return null;
  const person = await resolvePerson(account, name);
  if (!person) return null;
  if (person.relationship !== "friends") return {};
  const me = account.userId;
  const before = await grantRow(account.db, me, person.personId);
  const shown = grantedCategories(before);
  if (!before || shown.size === 0) return {};
  const facts = await showcaseFacts(
    ownerReadScope(person.personId, before.timeZone),
    shown,
  );
  // RD-C-59: the grant must still hold, for every category read.
  const still = grantedCategories(
    await grantRow(account.db, me, person.personId),
  );
  if ([...shown].some((c) => !still.has(c))) return {};
  return projectShowcase(facts, shown);
}

/* ------------------------------------------------------------- search */

export type PersonRow = {
  username: string;
  displayName: string | null;
  relationship: RelationshipValue;
};

/**
 * Discoverable, active accounts whose username starts with `prefix` (already
 * reduced to the username alphabet, so it carries no LIKE wildcard), without
 * the actor and anyone blocked either way. Exact match first, then shorter.
 */
export async function searchPeople(
  account: Account,
  prefix: string,
): Promise<PersonRow[]> {
  if (!/^[a-z0-9_]+$/.test(prefix)) return [];
  const me = account.userId;
  const rows = await account.db.$queryRaw<
    {
      username: string;
      displayName: string | null;
      fstatus: FriendStatus;
      requestedBy: string | null;
    }[]
  >`
    SELECT p."username", p."display_name" AS "displayName",
      f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy"
    FROM "profiles" p
    LEFT JOIN "friendships" f
      ON f."user_low" = LEAST(p."user_id", ${me}::uuid) AND f."user_high" = GREATEST(p."user_id", ${me}::uuid)
    WHERE p."discoverable" AND p."status"::text = 'active'
      AND left(p."username", char_length(${prefix})) = ${prefix}
      AND p."user_id" <> ${me}::uuid
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
           OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))
    ORDER BY (p."username" = ${prefix}) DESC, char_length(p."username"), p."username"
    LIMIT ${PEOPLE_RESULTS_MAX}`;
  return rows.map((r) => ({
    username: r.username,
    displayName: r.displayName,
    relationship: relationshipOf(me, { ...r, iBlocked: false }),
  }));
}

/* ---------------------------------------------------------- friendships */

type PairRow = {
  id: string;
  status: "pending" | "accepted";
  requestedBy: string;
};

/**
 * One transaction-scoped lock per PAIR of accounts (review NB1), taken by
 * every write that changes how two accounts relate (request, accept, block),
 * so a block can't interleave with a request or an accept.
 */
export async function lockRelationship(
  db: AccountDb,
  a: string,
  b: string,
): Promise<void> {
  const [low, high] = pair(a, b);
  await db.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${low + ":" + high}, 0))::text AS "locked"`;
}

async function blockedEitherWay(
  db: AccountDb,
  a: string,
  b: string,
): Promise<boolean> {
  const rows = await db.$queryRaw<{ x: boolean }[]>`
    SELECT EXISTS (
      SELECT 1 FROM "user_blocks"
      WHERE ("user_id" = ${a}::uuid AND "blocked_user_id" = ${b}::uuid)
         OR ("user_id" = ${b}::uuid AND "blocked_user_id" = ${a}::uuid)) AS "x"`;
  return rows[0]?.x === true;
}

async function lockPair(
  db: AccountDb,
  a: string,
  b: string,
): Promise<PairRow | null> {
  const [low, high] = pair(a, b);
  const rows = await db.$queryRaw<PairRow[]>`
    SELECT "id"::text AS "id", "status"::text AS "status", "requested_by"::text AS "requestedBy"
    FROM "friendships" WHERE "user_low" = ${low}::uuid AND "user_high" = ${high}::uuid
    FOR UPDATE`;
  return rows[0] ?? null;
}

export async function countPendingRequestsFrom(
  db: AccountDb,
  me: string,
): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS "n" FROM "friendships"
    WHERE "status" = 'pending' AND "requested_by" = ${me}::uuid`;
  return rows[0]?.n ?? 0;
}

/**
 * A request from the actor to `other` (RD-26): inserts a pending row, or —
 * when `other` already asked — accepts theirs. The unique pair key makes two
 * simultaneous requests end as one friendship.
 */
export async function requestFriendship(
  db: AccountDb,
  me: string,
  other: string,
  now: Date,
): Promise<"requested" | "accepted" | "unchanged" | "blocked"> {
  await lockRelationship(db, me, other);
  if (await blockedEitherWay(db, me, other)) return "blocked";
  const [low, high] = pair(me, other);
  const inserted = await db.$queryRaw<{ id: string }[]>`
    INSERT INTO "friendships" ("id", "user_low", "user_high", "requested_by", "status", "created_at", "updated_at")
    VALUES (${randomUUID()}::uuid, ${low}::uuid, ${high}::uuid, ${me}::uuid, 'pending', ${now}, ${now})
    ON CONFLICT ("user_low", "user_high") DO NOTHING
    RETURNING "id"::text AS "id"`;
  if (inserted.length > 0) return "requested";
  const row = await lockPair(db, me, other);
  if (!row) return "unchanged";
  if (row.status === "pending" && row.requestedBy === other) {
    await acceptPair(db, row.id, now);
    return "accepted";
  }
  return "unchanged";
}

async function acceptPair(db: AccountDb, id: string, now: Date) {
  await db.$executeRaw`
    UPDATE "friendships" SET "status" = 'accepted', "accepted_at" = ${now}, "updated_at" = ${now}
    WHERE "id" = ${id}::uuid`;
}

/** Accept `other`'s pending request. False when there is none. */
export async function acceptFriendship(
  db: AccountDb,
  me: string,
  other: string,
  now: Date,
): Promise<"accepted" | "already" | false> {
  await lockRelationship(db, me, other);
  if (await blockedEitherWay(db, me, other)) return false;
  const row = await lockPair(db, me, other);
  if (!row) return false;
  if (row.status === "accepted") return "already";
  if (row.requestedBy !== other) return false;
  await acceptPair(db, row.id, now);
  return "accepted";
}

/**
 * Ends a relationship row: `decline` (their pending request), `cancel` (the
 * actor's pending request), `remove` (a friendship), or `either` (cancel or
 * remove, for `DELETE /friends/{username}`). False when nothing matched.
 */
export async function endFriendship(
  db: AccountDb,
  me: string,
  other: string,
  mode: "decline" | "cancel" | "remove" | "either",
): Promise<boolean> {
  const row = await lockPair(db, me, other);
  if (!row) return false;
  const ok =
    mode === "decline"
      ? row.status === "pending" && row.requestedBy === other
      : mode === "cancel"
        ? row.status === "pending" && row.requestedBy === me
        : mode === "remove"
          ? row.status === "accepted"
          : row.status === "accepted" || row.requestedBy === me;
  if (!ok) return false;
  await db.$executeRaw`DELETE FROM "friendships" WHERE "id" = ${row.id}::uuid`;
  return true;
}

export type RelationshipLists = {
  friends: PersonRow[];
  incoming: PersonRow[];
  outgoing: PersonRow[];
  blocked: PersonRow[];
};

export async function listRelationships(
  account: Account,
): Promise<RelationshipLists> {
  const me = account.userId;
  const rows = await account.db.$queryRaw<
    {
      username: string;
      displayName: string | null;
      fstatus: "pending" | "accepted";
      requestedBy: string;
    }[]
  >`
    SELECT p."username", p."display_name" AS "displayName",
      f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy"
    FROM "friendships" f
    JOIN "profiles" p ON p."user_id" = CASE WHEN f."user_low" = ${me}::uuid THEN f."user_high" ELSE f."user_low" END
    WHERE (f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid)
      AND p."status"::text = 'active' AND p."username" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
           OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))
    ORDER BY lower(coalesce(p."display_name", p."username")), p."username"`;
  const blocked = await account.db.$queryRaw<
    { username: string; displayName: string | null }[]
  >`
    SELECT p."username", p."display_name" AS "displayName"
    FROM "user_blocks" b JOIN "profiles" p ON p."user_id" = b."blocked_user_id"
    WHERE b."user_id" = ${me}::uuid AND p."username" IS NOT NULL
    ORDER BY b."created_at" DESC`;
  const out: RelationshipLists = {
    friends: [],
    incoming: [],
    outgoing: [],
    blocked: blocked.map((b) => ({ ...b, relationship: "blocked" })),
  };
  for (const r of rows) {
    const relationship = relationshipOf(me, { ...r, iBlocked: false });
    const person = {
      username: r.username,
      displayName: r.displayName,
      relationship,
    };
    if (relationship === "friends") out.friends.push(person);
    else if (relationship === "incoming") out.incoming.push(person);
    else out.outgoing.push(person);
  }
  return out;
}

/** One of the Friends screen's three lists (RD-E-79). */
export type RelationshipGroup = "friends" | "incoming" | "outgoing";

/** A list's page request: its 1-based page and the shared page size. */
export type GroupPage = { page: number | null; pageSize: number };

/**
 * A friends search term as a LIKE pattern, or null for none (GainPeak 2.0
 * E5b; RD-E-79): trimmed, a leading "@" dropped, at most 64 characters, and
 * every LIKE wildcard escaped, so a "%" or "_" a lifter types matches itself.
 * The device's old in-memory filter matched the same way (substring of the
 * username or the display name, ignoring case).
 */
export function friendsSearchPattern(
  raw: string | null | undefined,
): string | null {
  const q = (raw ?? "").trim().replace(/^@/, "").slice(0, 64);
  if (q === "") return null;
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * The Friends screen's lists, paged (GainPeak 2.0 E5b; RD-E-70, RD-E-79):
 * friends, requests to the actor, and the actor's sent requests, each its own
 * numbered list of `pageSize` (20), with the same predicates and order as
 * `listRelationships` (the other person active with a username, no block
 * either way; by display name or username, then username, which is unique),
 * optionally narrowed by `pattern` (`friendsSearchPattern`) on the username or
 * display name. Bounded: one COUNT statement for all three totals and the
 * blocked count, then one `LIMIT`/`OFFSET` read per list. Public fields and
 * the relationship only; no training table is read.
 */
export async function listRelationshipPages(
  account: Account,
  query: {
    pattern: string | null;
    pages: Record<RelationshipGroup, GroupPage>;
  },
): Promise<{
  lists: Record<RelationshipGroup, { meta: PageMeta; items: PersonRow[] }>;
  blockedCount: number;
}> {
  const me = account.userId;
  const pattern = query.pattern;
  const counts = await account.db.$queryRaw<
    { friends: number; incoming: number; outgoing: number; blocked: number }[]
  >`
    SELECT
      count(*) FILTER (WHERE f."status"::text = 'accepted')::int AS "friends",
      count(*) FILTER (WHERE f."status"::text = 'pending' AND f."requested_by" <> ${me}::uuid)::int AS "incoming",
      count(*) FILTER (WHERE f."status"::text = 'pending' AND f."requested_by" = ${me}::uuid)::int AS "outgoing",
      (SELECT count(*)::int FROM "user_blocks" b2 JOIN "profiles" p2 ON p2."user_id" = b2."blocked_user_id"
        WHERE b2."user_id" = ${me}::uuid AND p2."username" IS NOT NULL) AS "blocked"
    FROM "friendships" f
    JOIN "profiles" p ON p."user_id" = CASE WHEN f."user_low" = ${me}::uuid THEN f."user_high" ELSE f."user_low" END
    WHERE (f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid)
      AND p."status"::text = 'active' AND p."username" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
           OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))
      AND (${pattern}::text IS NULL OR p."username" ILIKE ${pattern}::text OR p."display_name" ILIKE ${pattern}::text)`;
  const totals = counts[0] ?? {
    friends: 0,
    incoming: 0,
    outgoing: 0,
    blocked: 0,
  };
  const groups: RelationshipGroup[] = ["friends", "incoming", "outgoing"];
  const read = async (group: RelationshipGroup) => {
    const meta = pageMeta(
      totals[group],
      query.pages[group].page,
      query.pages[group].pageSize,
    );
    if (totals[group] === 0) return { meta, items: [] as PersonRow[] };
    const status = group === "friends" ? "accepted" : "pending";
    // null: either side asked (friends); true: the actor asked (sent).
    const mine = group === "friends" ? null : group === "outgoing";
    const rows = await account.db.$queryRaw<
      { username: string; displayName: string | null }[]
    >`
      SELECT p."username", p."display_name" AS "displayName"
      FROM "friendships" f
      JOIN "profiles" p ON p."user_id" = CASE WHEN f."user_low" = ${me}::uuid THEN f."user_high" ELSE f."user_low" END
      WHERE (f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid)
        AND p."status"::text = 'active' AND p."username" IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM "user_blocks" b
          WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
             OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))
        AND f."status"::text = ${status}
        AND (${mine}::boolean IS NULL OR (f."requested_by" = ${me}::uuid) = ${mine}::boolean)
        AND (${pattern}::text IS NULL OR p."username" ILIKE ${pattern}::text OR p."display_name" ILIKE ${pattern}::text)
      ORDER BY lower(coalesce(p."display_name", p."username")), p."username"
      LIMIT ${meta.pageSize} OFFSET ${pageOffset(meta)}`;
    const relationship: RelationshipValue = group;
    return {
      meta,
      items: rows.map((r) => ({ ...r, relationship })),
    };
  };
  const [friends, incoming, outgoing] = await Promise.all(groups.map(read));
  return {
    lists: { friends, incoming, outgoing },
    blockedCount: totals.blocked,
  };
}

/**
 * Blocked accounts, paged (GainPeak 2.0 E5b; RD-E-70, RD-E-79): the actor's
 * own blocks, newest first (then username), 20 a page; bounded by one COUNT
 * and one `LIMIT`/`OFFSET` read. Only the blocked person's public fields.
 */
export async function listBlockedPage(
  account: Account,
  query: GroupPage,
): Promise<{ meta: PageMeta; items: PersonRow[] }> {
  const me = account.userId;
  const count = await account.db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS "n"
    FROM "user_blocks" b JOIN "profiles" p ON p."user_id" = b."blocked_user_id"
    WHERE b."user_id" = ${me}::uuid AND p."username" IS NOT NULL`;
  const meta = pageMeta(count[0]?.n ?? 0, query.page, query.pageSize);
  if (meta.total === 0) return { meta, items: [] };
  const rows = await account.db.$queryRaw<
    { username: string; displayName: string | null }[]
  >`
    SELECT p."username", p."display_name" AS "displayName"
    FROM "user_blocks" b JOIN "profiles" p ON p."user_id" = b."blocked_user_id"
    WHERE b."user_id" = ${me}::uuid AND p."username" IS NOT NULL
    ORDER BY b."created_at" DESC, p."username"
    LIMIT ${meta.pageSize} OFFSET ${pageOffset(meta)}`;
  return {
    meta,
    items: rows.map((r) => ({ ...r, relationship: "blocked" })),
  };
}

/**
 * Overload 2.0 B (spec §8.2, RD-B-5): how many accepted friends the actor
 * has, counted with exactly the predicates `listRelationships` uses for its
 * `friends` list (accepted, the other person active with a username, no
 * block either way), so the profile's Friends count always equals the
 * Friends list. It reads no profile field and no training table, and
 * returns a number only.
 */
export async function countFriends(account: Account): Promise<number> {
  const me = account.userId;
  const rows = await account.db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS "n"
    FROM "friendships" f
    JOIN "profiles" p ON p."user_id" = CASE WHEN f."user_low" = ${me}::uuid THEN f."user_high" ELSE f."user_low" END
    WHERE (f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid)
      AND f."status"::text = 'accepted'
      AND p."status"::text = 'active' AND p."username" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
           OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))`;
  return rows[0]?.n ?? 0;
}

/* --------------------------------------------------------------- blocks */

/**
 * Block (RD-37), in the caller's transaction: the block row, the pair's
 * friendship or request gone, and pending invitations between them closed —
 * the blocker's own sends as `withdrawn` (they did it), the other person's
 * sends as `declined` (indistinguishable from an ordinary decline, so the
 * block isn't revealed).
 */
export async function blockPerson(
  db: AccountDb,
  me: string,
  other: string,
  now: Date,
): Promise<void> {
  await lockRelationship(db, me, other);
  await db.$executeRaw`
    INSERT INTO "user_blocks" ("id", "user_id", "blocked_user_id", "created_at")
    VALUES (${randomUUID()}::uuid, ${me}::uuid, ${other}::uuid, ${now})
    ON CONFLICT ("user_id", "blocked_user_id") DO NOTHING`;
  const [low, high] = pair(me, other);
  await db.$executeRaw`
    DELETE FROM "friendships" WHERE "user_low" = ${low}::uuid AND "user_high" = ${high}::uuid`;
  await db.$executeRaw`
    UPDATE "share_invitations"
    SET "status" = (CASE WHEN "user_id" = ${me}::uuid THEN 'withdrawn' ELSE 'declined' END)::"ShareInvitationStatus",
      "responded_at" = ${now}, "updated_at" = ${now}
    WHERE "status" = 'pending'
      AND (("user_id" = ${me}::uuid AND "recipient_id" = ${other}::uuid)
        OR ("user_id" = ${other}::uuid AND "recipient_id" = ${me}::uuid))`;
}

/** Unblock by username among the actor's own blocks. */
export async function unblockByUsername(
  account: Account,
  username: string,
): Promise<PersonRow | null> {
  const rows = await account.db.$queryRaw<
    { username: string; displayName: string | null }[]
  >`
    DELETE FROM "user_blocks" b USING "profiles" p
    WHERE b."user_id" = ${account.userId}::uuid AND b."blocked_user_id" = p."user_id" AND p."username" = ${username}
    RETURNING p."username", p."display_name" AS "displayName"`;
  const r = rows[0];
  return r ? { ...r, relationship: "none" } : null;
}

/* ---------------------------------------------------------- invitations */

export type InvitationRow = {
  id: string;
  kind: WorkoutShareKindValue;
  title: string;
  snapshot: unknown;
  status: ShareInvitationStatusValue;
  createdAt: Date;
  respondedAt: Date | null;
  /** The other person. */
  person: PersonRow;
  /** Incoming pending only: the sender may still send this (RD-31). */
  eligible: boolean;
};

type RawInvitation = {
  id: string;
  kind: WorkoutShareKindValue;
  title: string;
  snapshot: unknown;
  status: ShareInvitationStatusValue;
  createdAt: Date;
  respondedAt: Date | null;
  senderId: string;
  username: string | null;
  displayName: string | null;
  otherActive: boolean;
  blockedEither: boolean;
  fstatus: FriendStatus;
  requestedBy: string | null;
  toDiscoverable: boolean;
  toPolicy: IncomingSharePolicyValue;
  toActive: boolean;
};

function toInvitation(me: string, r: RawInvitation): InvitationRow | null {
  if (!r.username) return null;
  const incoming = r.senderId !== me;
  const { allowed } = eligibleToSend({
    toActive: r.toActive,
    toHasUsername: true,
    toDiscoverable: r.toDiscoverable,
    toPolicy: r.toPolicy,
    fstatus: r.fstatus,
    blockedEither: r.blockedEither,
  });
  const eligible = incoming ? allowed && r.otherActive : true;
  return {
    id: r.id,
    kind: r.kind,
    title: r.title,
    snapshot: r.snapshot,
    status: r.status,
    createdAt: r.createdAt,
    respondedAt: r.respondedAt,
    person: {
      username: r.username,
      displayName: r.displayName,
      relationship: r.blockedEither
        ? "none"
        : relationshipOf(me, { ...r, iBlocked: false }),
    },
    eligible,
  };
}

/**
 * The invitation rows of one direction for the actor. `direction: "in"`
 * reads rows addressed TO the actor (the sender is the other person);
 * `"out"` reads the actor's own sends.
 */
async function invitationRows(
  db: AccountDb,
  me: string,
  direction: "in" | "out",
  options: { id?: string; lock?: boolean; limit?: number } = {},
): Promise<RawInvitation[]> {
  const limit = options.limit ?? 50;
  const idFilter = options.id ?? null;
  const lock = options.lock === true;
  // Two fixed statements (no SQL assembled from strings): the actor's column
  // decides which side is "me".
  if (direction === "in") {
    const rows = lock
      ? await db.$queryRaw<RawInvitation[]>`
        SELECT i."id"::text AS "id", i."kind"::text AS "kind", i."title", i."snapshot",
          i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt",
          i."user_id"::text AS "senderId", o."username", o."display_name" AS "displayName",
          (o."status"::text = 'active') AS "otherActive",
          EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
          f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
          r."discoverable" AS "toDiscoverable", r."incoming_shares"::text AS "toPolicy", (r."status"::text = 'active') AS "toActive"
        FROM "share_invitations" i
        JOIN "profiles" o ON o."user_id" = i."user_id"
        JOIN "profiles" r ON r."user_id" = i."recipient_id"
        LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
        WHERE i."recipient_id" = ${me}::uuid AND i."id" = ${idFilter}::uuid
        FOR UPDATE OF i`
      : await db.$queryRaw<RawInvitation[]>`
        SELECT i."id"::text AS "id", i."kind"::text AS "kind", i."title", i."snapshot",
          i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt",
          i."user_id"::text AS "senderId", o."username", o."display_name" AS "displayName",
          (o."status"::text = 'active') AS "otherActive",
          EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
          f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
          r."discoverable" AS "toDiscoverable", r."incoming_shares"::text AS "toPolicy", (r."status"::text = 'active') AS "toActive"
        FROM "share_invitations" i
        JOIN "profiles" o ON o."user_id" = i."user_id"
        JOIN "profiles" r ON r."user_id" = i."recipient_id"
        LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
        WHERE i."recipient_id" = ${me}::uuid AND (${idFilter}::uuid IS NULL OR i."id" = ${idFilter}::uuid)
        ORDER BY (i."status" = 'pending') DESC, i."created_at" DESC
        LIMIT ${limit}`;
    return rows;
  }
  return db.$queryRaw<RawInvitation[]>`
    SELECT i."id"::text AS "id", i."kind"::text AS "kind", i."title", i."snapshot",
      i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt",
      i."user_id"::text AS "senderId", o."username", o."display_name" AS "displayName",
      (o."status"::text = 'active') AS "otherActive",
      EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
      f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
      o."discoverable" AS "toDiscoverable", o."incoming_shares"::text AS "toPolicy", (o."status"::text = 'active') AS "toActive"
    FROM "share_invitations" i
    JOIN "profiles" o ON o."user_id" = i."recipient_id"
    LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
    WHERE i."user_id" = ${me}::uuid AND (${idFilter}::uuid IS NULL OR i."id" = ${idFilter}::uuid)
    ORDER BY i."created_at" DESC
    LIMIT ${limit}`;
}

/** Incoming (eligible pending first, then history) and outgoing. */
export async function listInvitations(
  account: Account,
): Promise<{ incoming: InvitationRow[]; outgoing: InvitationRow[] }> {
  const me = account.userId;
  const incoming = (await invitationRows(account.db, me, "in"))
    .map((r) => toInvitation(me, r))
    .filter((r): r is InvitationRow => r !== null)
    // A pending invitation its sender may no longer send is hidden (RD-31).
    .filter((r) => r.status !== "pending" || r.eligible);
  const outgoing = (await invitationRows(account.db, me, "out"))
    .map((r) => toInvitation(me, r))
    .filter((r): r is InvitationRow => r !== null);
  return { incoming, outgoing };
}

/**
 * Shared with me and Shared by me, paged (GainPeak 2.0 E5b; RD-E-70,
 * RD-E-81): each direction its own numbered list of `pageSize` (20), so
 * nothing is silently cut at 50 any more. The rows and their order are
 * `listInvitations`' (incoming: pending first, then newest; outgoing: newest;
 * then id), with its filters moved into SQL so a page is never short: the
 * other person has a username, and an incoming PENDING invitation shows only
 * while its sender may still send it (RD-31: the sender active, the actor
 * active, no block either way, the actor visible to them, and the actor's
 * incoming-shares setting allowing them — `eligibleToSend`'s rule, written
 * once more here and pinned equal to it by the integration suite). Also
 * counts the pending incoming ones (the tab badge). Bounded: one COUNT
 * statement, then one `LIMIT`/`OFFSET` read per direction.
 */
export async function listInvitationPages(
  account: Account,
  pages: { incoming: GroupPage; outgoing: GroupPage },
): Promise<{
  incoming: { meta: PageMeta; items: InvitationRow[] };
  outgoing: { meta: PageMeta; items: InvitationRow[] };
  pendingIncoming: number;
}> {
  const me = account.userId;
  const db = account.db;
  const counts = await db.$queryRaw<
    { incoming: number; pending: number; outgoing: number }[]
  >`
    SELECT
      count(*) FILTER (WHERE i."recipient_id" = ${me}::uuid)::int AS "incoming",
      count(*) FILTER (WHERE i."recipient_id" = ${me}::uuid AND i."status"::text = 'pending')::int AS "pending",
      count(*) FILTER (WHERE i."user_id" = ${me}::uuid)::int AS "outgoing"
    FROM "share_invitations" i
    JOIN "profiles" s ON s."user_id" = i."user_id"
    JOIN "profiles" r ON r."user_id" = i."recipient_id"
    LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
    WHERE (
        i."recipient_id" = ${me}::uuid AND s."username" IS NOT NULL
        AND (i."status"::text <> 'pending' OR (
          s."status"::text = 'active' AND r."status"::text = 'active'
          AND NOT EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id"))
          AND (r."discoverable" OR f."status" IS NOT NULL)
          AND (r."incoming_shares"::text = 'anyone' OR (r."incoming_shares"::text = 'friends' AND f."status"::text = 'accepted'))
        ))
      ) OR (i."user_id" = ${me}::uuid AND r."username" IS NOT NULL)`;
  const totals = counts[0] ?? { incoming: 0, pending: 0, outgoing: 0 };
  const inMeta = pageMeta(
    totals.incoming,
    pages.incoming.page,
    pages.incoming.pageSize,
  );
  const outMeta = pageMeta(
    totals.outgoing,
    pages.outgoing.page,
    pages.outgoing.pageSize,
  );
  const [inRows, outRows] = await Promise.all([
    totals.incoming === 0
      ? Promise.resolve([] as RawInvitation[])
      : db.$queryRaw<RawInvitation[]>`
        SELECT i."id"::text AS "id", i."kind"::text AS "kind", i."title", i."snapshot",
          i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt",
          i."user_id"::text AS "senderId", o."username", o."display_name" AS "displayName",
          (o."status"::text = 'active') AS "otherActive",
          EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
          f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
          r."discoverable" AS "toDiscoverable", r."incoming_shares"::text AS "toPolicy", (r."status"::text = 'active') AS "toActive"
        FROM "share_invitations" i
        JOIN "profiles" o ON o."user_id" = i."user_id"
        JOIN "profiles" r ON r."user_id" = i."recipient_id"
        LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
        WHERE i."recipient_id" = ${me}::uuid AND o."username" IS NOT NULL
          AND (i."status"::text <> 'pending' OR (
            o."status"::text = 'active' AND r."status"::text = 'active'
            AND NOT EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id"))
            AND (r."discoverable" OR f."status" IS NOT NULL)
            AND (r."incoming_shares"::text = 'anyone' OR (r."incoming_shares"::text = 'friends' AND f."status"::text = 'accepted'))
          ))
        ORDER BY (i."status" = 'pending') DESC, i."created_at" DESC, i."id" DESC
        LIMIT ${inMeta.pageSize} OFFSET ${pageOffset(inMeta)}`,
    totals.outgoing === 0
      ? Promise.resolve([] as RawInvitation[])
      : db.$queryRaw<RawInvitation[]>`
        SELECT i."id"::text AS "id", i."kind"::text AS "kind", i."title", i."snapshot",
          i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt",
          i."user_id"::text AS "senderId", o."username", o."display_name" AS "displayName",
          (o."status"::text = 'active') AS "otherActive",
          EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
          f."status"::text AS "fstatus", f."requested_by"::text AS "requestedBy",
          o."discoverable" AS "toDiscoverable", o."incoming_shares"::text AS "toPolicy", (o."status"::text = 'active') AS "toActive"
        FROM "share_invitations" i
        JOIN "profiles" o ON o."user_id" = i."recipient_id"
        LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
        WHERE i."user_id" = ${me}::uuid AND o."username" IS NOT NULL
        ORDER BY i."created_at" DESC, i."id" DESC
        LIMIT ${outMeta.pageSize} OFFSET ${pageOffset(outMeta)}`,
  ]);
  const map = (rows: RawInvitation[]) =>
    rows
      .map((r) => toInvitation(me, r))
      .filter((r): r is InvitationRow => r !== null);
  return {
    incoming: { meta: inMeta, items: map(inRows) },
    outgoing: { meta: outMeta, items: map(outRows) },
    pendingIncoming: totals.pending,
  };
}

/** One invitation addressed to the actor (optionally locked FOR UPDATE). */
export async function invitationForRecipient(
  account: Account,
  id: string,
  options: { db?: AccountDb; lock?: boolean } = {},
): Promise<InvitationRow | null> {
  const db = options.db ?? account.db;
  const rows = await invitationRows(db, account.userId, "in", {
    id,
    lock: options.lock,
    limit: 1,
  });
  return rows[0] ? toInvitation(account.userId, rows[0]) : null;
}

/**
 * Launch readiness (GAIN-377): an invitation addressed to the actor, with its
 * sender's id, for the reports module ONLY (a guard pins the caller). The
 * sender id never leaves the server.
 */
export async function reportTargetForInvitation(
  account: Account,
  id: string,
): Promise<{
  senderId: string;
  username: string;
  displayName: string | null;
  kind: WorkoutShareKindValue;
  title: string;
  snapshot: unknown;
} | null> {
  const rows = await invitationRows(account.db, account.userId, "in", {
    id,
    limit: 1,
  });
  const r = rows[0];
  if (!r || !r.username) return null;
  return {
    senderId: r.senderId,
    username: r.username,
    displayName: r.displayName,
    kind: r.kind,
    title: r.title,
    snapshot: r.snapshot,
  };
}

/** One of the actor's own sends. */
export async function invitationForSender(
  account: Account,
  id: string,
  options: { db?: AccountDb } = {},
): Promise<InvitationRow | null> {
  const db = options.db ?? account.db;
  const rows = await invitationRows(db, account.userId, "out", {
    id,
    limit: 1,
  });
  return rows[0] ? toInvitation(account.userId, rows[0]) : null;
}

/** Pending → a terminal state, on a row the actor may act on. */
export async function settleInvitation(
  db: AccountDb,
  account: Account,
  id: string,
  to: "accepted" | "declined" | "withdrawn",
  now: Date,
): Promise<boolean> {
  const me = account.userId;
  const n =
    to === "withdrawn"
      ? await db.$executeRaw`
        UPDATE "share_invitations" SET "status" = 'withdrawn', "responded_at" = ${now}, "updated_at" = ${now}
        WHERE "id" = ${id}::uuid AND "user_id" = ${me}::uuid AND "status" = 'pending'`
      : await db.$executeRaw`
        UPDATE "share_invitations" SET "status" = ${to}::"ShareInvitationStatus", "responded_at" = ${now}, "updated_at" = ${now}
        WHERE "id" = ${id}::uuid AND "recipient_id" = ${me}::uuid AND "status" = 'pending'`;
  return n > 0;
}

/**
 * Insert an invitation, or refresh the actor's pending one for the same
 * source and person (RD-25). The caller holds the eligibility check and the
 * cap; a concurrent duplicate loses the partial unique index and the caller
 * retries, which then refreshes.
 */
export async function upsertInvitation(
  db: AccountDb,
  me: string,
  recipient: string,
  input: {
    kind: WorkoutShareKindValue;
    title: string;
    snapshot: unknown;
    sourceId: string;
  },
  now: Date,
  cap: number,
): Promise<{ id: string; refreshed: boolean } | "capped"> {
  const snapshot = JSON.stringify(input.snapshot);
  const existing = await db.$queryRaw<{ id: string }[]>`
    SELECT "id"::text AS "id" FROM "share_invitations"
    WHERE "user_id" = ${me}::uuid AND "recipient_id" = ${recipient}::uuid
      AND "kind" = ${input.kind}::"WorkoutShareKind" AND "source_id" = ${input.sourceId}::uuid
      AND "status" = 'pending'
    FOR UPDATE`;
  if (existing[0]) {
    await db.$executeRaw`
      UPDATE "share_invitations" SET "title" = ${input.title}, "snapshot" = ${snapshot}::jsonb, "updated_at" = ${now}
      WHERE "id" = ${existing[0].id}::uuid`;
    return { id: existing[0].id, refreshed: true };
  }
  // A refresh is always allowed; a new send counts against the cap (RD-28).
  if ((await countPendingInvitationsFrom(db, me)) >= cap) return "capped";
  const id = randomUUID();
  await db.$executeRaw`
    INSERT INTO "share_invitations" ("id", "user_id", "recipient_id", "kind", "title", "snapshot", "source_id", "status", "created_at", "updated_at")
    VALUES (${id}::uuid, ${me}::uuid, ${recipient}::uuid, ${input.kind}::"WorkoutShareKind", ${input.title}, ${snapshot}::jsonb, ${input.sourceId}::uuid, 'pending', ${now}, ${now})`;
  return { id, refreshed: false };
}

export async function countPendingInvitationsFrom(
  db: AccountDb,
  me: string,
): Promise<number> {
  const rows = await db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS "n" FROM "share_invitations"
    WHERE "user_id" = ${me}::uuid AND "status" = 'pending'`;
  return rows[0]?.n ?? 0;
}

/** The inbox indicator (spec §4): eligible pending invitations and requests. */
export async function socialCounts(
  account: Account,
): Promise<{ pendingInvitations: number; incomingRequests: number }> {
  const me = account.userId;
  // Pending only, no snapshot: the same eligibility as the inbox (RD-31),
  // decided by eligibleToSend on a handful of small columns (review NB2).
  const pendingRows = await account.db.$queryRaw<
    {
      otherActive: boolean;
      blockedEither: boolean;
      fstatus: FriendStatus;
      toDiscoverable: boolean;
      toPolicy: IncomingSharePolicyValue;
      toActive: boolean;
    }[]
  >`
    SELECT (o."status"::text = 'active' AND o."username" IS NOT NULL) AS "otherActive",
      EXISTS (SELECT 1 FROM "user_blocks" b WHERE (b."user_id" = i."user_id" AND b."blocked_user_id" = i."recipient_id") OR (b."user_id" = i."recipient_id" AND b."blocked_user_id" = i."user_id")) AS "blockedEither",
      f."status"::text AS "fstatus",
      r."discoverable" AS "toDiscoverable", r."incoming_shares"::text AS "toPolicy", (r."status"::text = 'active') AS "toActive"
    FROM "share_invitations" i
    JOIN "profiles" o ON o."user_id" = i."user_id"
    JOIN "profiles" r ON r."user_id" = i."recipient_id"
    LEFT JOIN "friendships" f ON f."user_low" = LEAST(i."user_id", i."recipient_id") AND f."user_high" = GREATEST(i."user_id", i."recipient_id")
    WHERE i."recipient_id" = ${me}::uuid AND i."status" = 'pending'
    LIMIT 500`;
  const pending = pendingRows.filter(
    (r) =>
      r.otherActive && eligibleToSend({ ...r, toHasUsername: true }).allowed,
  ).length;
  const requests = await account.db.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS "n" FROM "friendships" f
    JOIN "profiles" p ON p."user_id" = f."requested_by"
    WHERE f."status" = 'pending' AND f."requested_by" <> ${me}::uuid
      AND (f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid)
      AND p."status"::text = 'active' AND p."username" IS NOT NULL
      AND NOT EXISTS (
        SELECT 1 FROM "user_blocks" b
        WHERE (b."user_id" = ${me}::uuid AND b."blocked_user_id" = p."user_id")
           OR (b."user_id" = p."user_id" AND b."blocked_user_id" = ${me}::uuid))`;
  return { pendingInvitations: pending, incomingRequests: requests[0]?.n ?? 0 };
}

/* ---------------------------------------------- account deletion, export */

/**
 * Deleting an account (CLAUDE.md, RD-38): the rows OTHER accounts hold that
 * name it — friendships either way, other people's blocks of it, and
 * invitations addressed to it. Its own blocks and sent invitations go through
 * the scoped deletion order. Runs inside the deletion transaction.
 */
export async function deleteSocialRowsFor(
  account: Account,
  db: AccountDb,
): Promise<void> {
  const me = account.userId;
  await db.$executeRaw`
    DELETE FROM "friendships" WHERE "user_low" = ${me}::uuid OR "user_high" = ${me}::uuid`;
  await db.$executeRaw`
    DELETE FROM "user_blocks" WHERE "blocked_user_id" = ${me}::uuid`;
  await db.$executeRaw`
    DELETE FROM "share_invitations" WHERE "recipient_id" = ${me}::uuid`;
}

/** The export's social part (spec §9): usernames only, no snapshots. */
export async function exportSocial(account: Account): Promise<{
  friends: { username: string; since: string | null }[];
  requests: { username: string; direction: "incoming" | "outgoing" }[];
  blocked: { username: string }[];
  invitations: {
    direction: "sent" | "received";
    username: string | null;
    kind: string;
    title: string;
    status: string;
    createdAt: string;
    respondedAt: string | null;
  }[];
}> {
  const me = account.userId;
  const friendRows = await account.db.$queryRaw<
    {
      username: string | null;
      status: string;
      requestedBy: string;
      acceptedAt: Date | null;
    }[]
  >`
    SELECT p."username", f."status"::text AS "status", f."requested_by"::text AS "requestedBy", f."accepted_at" AS "acceptedAt"
    FROM "friendships" f
    JOIN "profiles" p ON p."user_id" = CASE WHEN f."user_low" = ${me}::uuid THEN f."user_high" ELSE f."user_low" END
    WHERE f."user_low" = ${me}::uuid OR f."user_high" = ${me}::uuid`;
  const blocked = await account.db.$queryRaw<{ username: string | null }[]>`
    SELECT p."username" FROM "user_blocks" b JOIN "profiles" p ON p."user_id" = b."blocked_user_id"
    WHERE b."user_id" = ${me}::uuid`;
  const invitations = await account.db.$queryRaw<
    {
      senderId: string;
      username: string | null;
      kind: string;
      title: string;
      status: string;
      createdAt: Date;
      respondedAt: Date | null;
    }[]
  >`
    SELECT i."user_id"::text AS "senderId", p."username", i."kind"::text AS "kind", i."title",
      i."status"::text AS "status", i."created_at" AS "createdAt", i."responded_at" AS "respondedAt"
    FROM "share_invitations" i
    JOIN "profiles" p ON p."user_id" = CASE WHEN i."user_id" = ${me}::uuid THEN i."recipient_id" ELSE i."user_id" END
    WHERE i."user_id" = ${me}::uuid OR i."recipient_id" = ${me}::uuid
    ORDER BY i."created_at"`;
  return {
    friends: friendRows
      .filter((f) => f.status === "accepted" && f.username)
      .map((f) => ({
        username: f.username as string,
        since: f.acceptedAt ? f.acceptedAt.toISOString() : null,
      })),
    requests: friendRows
      .filter((f) => f.status === "pending" && f.username)
      .map((f) => ({
        username: f.username as string,
        direction: f.requestedBy === me ? "outgoing" : "incoming",
      })),
    blocked: blocked
      .filter((b) => b.username)
      .map((b) => ({ username: b.username as string })),
    invitations: invitations.map((i) => ({
      direction: i.senderId === me ? "sent" : "received",
      username: i.username,
      kind: i.kind,
      title: i.title,
      status: i.status,
      createdAt: i.createdAt.toISOString(),
      respondedAt: i.respondedAt ? i.respondedAt.toISOString() : null,
    })),
  };
}
