# Overload 2.0 · C — Granular Social Privacy (spec)

**Version:** 0.1 (draft, 2026-12-14)
**Status:** Docs only (pitch, design, preview, spec, runbook). No implementation, no migration applied. Implementation follows §16, with an independent security review before `9z` touches `overload-dev` and a second, whole-phase review before the `CLAUDE.md` amendment (§20) lands.
**Linear:** milestone "Overload 2.0 — C Granular Social Privacy" (id `1d1d608b-c078-4c05-a2a0-79e8ed1fc461`) in project Overload V1. The workspace is at its free-plan issue limit, so no issue exists; the milestone description tracks progress and commits cite "(O2-C)".
**Pitch:** [pitch.md](pitch.md). **Design:** [design.md](design.md). **UI preview:** [preview.tsx](preview.tsx) (the visual contract; read it before any UI ticket). **Runbook:** [runbook.md](runbook.md).
**Program:**

- [../README.md](../README.md) (OD-8, OD-9, OD-11, OD-15, RD-9);
- [../phase-3-architecture.md](../phase-3-architecture.md) §7.1–§7.4 (§7.4 is binding), §9, §12 question 8, §13 Phase C;
- [../program-brief.md](../program-brief.md) §7 "Additional social privacy features" and §11 Phase C;
- the shipped social specs it builds on: Pitch 27B (profiles, friends, blocks, invitations; `social-access.ts`), Pitch 27C (private by default, `privacy_chosen_at`, migration `9w`), Overload 2.0 B ([spec](../o2-b-profile-friends/spec.md): RD-B-2, RD-B-3, RD-B-14, RD-B-42, RD-B-50, RD-B-95), A4 (new-best-set facts, `newBestSetsFor`), A5 (help catalogue, tours), A6 (fail-closed states, iPhone purchase words).

**Client scope:** both (web phone, tablet and desktop; iPhone), plus the mobile API.
**Capability:** Free, every part (RD-C-18). No plan is resolved for the viewer or the owner.
**Migration:** `9z_profile_visibility` (RD-C-14): three columns and one enum on `profiles`; `overload-dev` only. **Production:** not authorized (runbook). **Billing:** no change.

## 1. Summary

C lets a lifter show friends, and only friends, up to three things, each its own choice and **Only me by default**:

| Category | A friend sees | Never |
|---|---|---|
| **New best sets** (`recent_bests`) | The names of up to four **library** lifts on which the owner set a new best set in the last 30 days | A weight, reps, e1RM, a date, a gym, a custom exercise name |
| **Current block** (`current_block`) | The active block's name and its week ("week 3 of 8") | Sessions, exercises, split, schedule, deloads, dates, past blocks |
| **Workout count** (`workout_count`) | The number of finished workouts | Which workouts, when, what was in them |

Everything is computed on each read from the owner's own rows, on the owner's own scoped client, after `social-access.ts` has checked, on that request, that viewer and owner are active accepted friends with no block either way and that the owner chose Friends for that category. There is no Public. No shipped response changes shape. The phase also fixes the 27B mutual-block and suspension gap (RD-B-95): an account you blocked always reads as blocked.

## 2. Problem

See [pitch.md](pitch.md) §1. In short: friends can see nothing of each other's training, by design until now; the owner approved opt-in visibility (OD-9) under the strict rules of architecture §7.4; and a shipped 27B gap lets a blocker detect a block-back or a suspension.

## 3. Scope and non-scope

**In scope:** pitch §3. **Out of scope:** pitch §4. The reconciliation of the brief's six areas with §7.4 (the most restrictive approved reading, RD-C-1 to RD-C-6):

| Brief area | §7.4 constraint | C |
|---|---|---|
| Workout statistics | none beyond opt-in, friends only | **Built:** the all-time finished-workout count (RD-C-9) |
| Personal bests | "never per-set weights" | **Built in reduced form:** lift names with a new best in the last 30 days, no numbers (RD-C-7). **Weight × reps deferred:** needs an owner amendment of §7.4 (RD-C-2) |
| Completed workouts | "never … plans" (session names), and dates reveal a schedule | **Not built** beyond the count (RD-C-3) |
| Training blocks and archives | "never … plans" | **Built:** the active block's name and week only, which architecture §7.3 Tier 3 names as a candidate in the same approved document. Archives not built (RD-C-4, RD-C-8) |
| Progress highlights | "never … goals" | Covered by New best sets; goals reached and achievements not built (RD-C-5) |
| Friends-related information | third parties never opted in | **Not built** (RD-C-6) |

## 4. What exists (the deltas start here)

| Area | Code | Shipped behaviour |
|---|---|---|
| Social module | `apps/web/src/lib/data/social-access.ts` | The only reader of another account's profile fields and of `friendships`, `user_blocks` and the other side of `share_invitations`. Its SQL names only those four tables (`tests/unit/social-privacy-guards.test.ts`). `resolvePerson` returns null for a missing, inactive or blocking account before it looks at the viewer's own block (the RD-B-95 gap) |
| Profile service | `apps/web/src/lib/social/profiles.ts` | `getMySocial`, `updateMySocial` (sets `privacyChosenAt` only when `discoverable` or `incomingShares` changes value), `getProfile` (→ `ProfileDto`), `findPeople` |
| Owner-only profile reads | `apps/web/src/lib/profile/summary.ts`, `send-sources.ts` | B: `getProfileSummary` (counts, achievements, highlights), owner-only |
| New-best facts | `apps/web/src/lib/progression/logged-exercise-list.ts` | `newBestSetsFor(account, loggedSessionIds, tx?)`: for each finished workout, the exercises whose best working set beat every earlier finished performance in the same scope (`newBestOf`); Free |
| Week arithmetic | `apps/web/src/lib/logging/history-week.ts` `activeWeekNumber`; `packages/shared/src/profile/blocks.ts` `blockMetaLine` | B clamps the active week to 1…L |
| Profile table | `apps/web/prisma/schema.prisma` `Profile` (`profiles`) | `discoverable` (default false, 9w), `incoming_shares` (default friends, 9w), `privacy_chosen_at`; RLS enabled, no policies |
| Contracts | `packages/shared/src/contracts/social.ts`, `profile.ts` | `PersonDto`, `ProfileDto` (`username`, `displayName`, `relationship`, `bio`, `canSend`), `MySocialDto`; `ProfileSummaryDto` |
| Enums | `packages/shared/src/enums.ts` | Tuples with a parity test against `Prisma.$Enums` |
| Mobile API | `/me/social`, `/people/{username}`, `/friends`, `/blocks/{username}` … | Every entry in `tests/support/mobile-endpoints.ts` is covered by `tests/integration/isolation/mobile-api.int.test.ts` |
| Isolation | `tests/integration/isolation/friend-canary.int.test.ts`, `canary-world.ts`, `profile-summary.int.test.ts`, `social.int.test.ts`, `coverage.ts` | B's sweep: friend, requester, recipient, stranger, blocked, blocking; twice (A discoverable, A private) |
| Settings UI | web `app/(app)/settings/privacy/page.tsx` + `components/social/privacy-form.tsx`; iPhone `app/(tabs)/more/profile-social.tsx` → `social/MyProfileScreen.tsx` | One form, one Save |
| Friend profile UI | web `app/(app)/people/[username]/page.tsx`, `read-person.ts`, `components/social/person-profile.tsx`; iPhone `social/PersonScreen.tsx` | B |
| Export, deletion | `src/lib/accounts/export.ts` (the whole `profile` row), `src/lib/accounts/deletion.ts` (`Profile: tx.profile.deleteMany`) | Profile columns ride both |

## 5. Core concepts

- **Category.** One of `recent_bests`, `current_block`, `workout_count`. Fixed in code; adding one is a new pitch.
- **Visibility.** `only_me` or `friends`, per category, per account; `only_me` by default. No `public` (RD-C-11).
- **Showcase.** The projection of the owner's categories that are `friends` and have something to show, as `ShowcaseDto`. Computed on read; never stored or cached.
- **Showcase grant.** The decision, made only inside `social-access.ts` on each request, that a viewer may receive an owner's showcase: both active, owner has a username, accepted friendship, no block either way. A grant carries the owner's categories set to `friends` and a scoped `Account` for the owner. It never leaves `social-access.ts` except as a `ShowcaseDto`.
- **Owner scope.** The owner's facts are read through `showcaseFacts(owner, categories)` on a client built by `createAccountClient(owner.userId)`, so every read is AND-ed to the owner's `userId` by the scope layer: even a defect in a fact reader cannot reach a third account.
- **Omission rule.** A category appears in a `ShowcaseDto` only when it is shown **and** has something to show. Off and empty read the same (RD-C-10).

## 6. Data

### 6.1 Migration `9z_profile_visibility` (RD-C-13, RD-C-14, RD-C-15)

Hand-written, additive, after `9x_planned_added_exercises` and the reserved `9y_weight_units` (A4c, not yet applied anywhere). `9z` does not depend on `9y`.

```sql
-- Overload 2.0 C (O2-C): Granular Social Privacy. HAND-WRITTEN, reviewed.
-- After 9x (A3b) and the reserved 9y (A4c); independent of 9y.
--
-- Additive only. One enum and three columns on "profiles". Every existing row
-- gets 'only_me' for each category: nothing is shown to anyone until its
-- owner chooses. No backfill, and privacy_chosen_at is not touched (no one has
-- chosen these yet). No new table, so no RLS change: "profiles" keeps RLS
-- enabled with no policies (deny-all to the Data API).
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "ProfileVisibility" AS ENUM ('only_me', 'friends');

ALTER TABLE "profiles"
  ADD COLUMN "recent_bests_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "current_block_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "workout_count_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me';
```

`ADD COLUMN … NOT NULL DEFAULT` with a constant default is a metadata-only change on Postgres 11+ (no table rewrite, a brief `ACCESS EXCLUSIVE` lock). Reversal, if ever needed, is a human step from the runbook (drop the three columns and the type); no run drops anything.

### 6.2 Prisma

```prisma
/// Overload 2.0 C: who sees each showcase category. Only me by default (9z).
enum ProfileVisibility {
  only_me
  friends
}

model Profile {
  // … shipped fields …
  /// Overload 2.0 C (9z): read across accounts only by social-access.ts.
  recentBestsVisibility  ProfileVisibility @default(only_me) @map("recent_bests_visibility")
  currentBlockVisibility ProfileVisibility @default(only_me) @map("current_block_visibility")
  workoutCountVisibility ProfileVisibility @default(only_me) @map("workout_count_visibility")
}
```

`packages/shared/src/enums.ts` gains `PROFILE_VISIBILITIES = ["only_me", "friends"] as const` and `ProfileVisibilityValue`; the enum parity test covers it.

### 6.3 Definitions (computed on read, for one owner)

| Value | Definition |
|---|---|
| **Owner's today** | The calendar date in the owner's `profiles.time_zone` (never the viewer's) |
| **Recent bests** | (1) The owner's `LoggedSession` rows with `status = complete` and `scheduledFor` in `[today − 29, today]` (30 calendar days inclusive). (2) `newBestSetsFor(owner, thoseIds)` (shipped; the records' rule; a first performance is never a new best; a scheduled-deload week sets none). (3) Keep exercises that are **library** exercises (`Exercise.userId IS NULL`); drop custom ones. (4) One entry per exercise, dated by its latest new-best workout. (5) Order by that date descending, then exercise name ascending (locale-independent `<`). (6) The first four (`SHOWCASE_BESTS_MAX = 4`), as `{ exerciseName }` |
| **Current block** | The owner's `Mesocycle` with `status = active` and a `startDate` on or before the owner's today. `week` = B's clamped arithmetic (`floor((today − startDate) / 7) + 1`, clamped to `1…lengthWeeks`), `weeks` = `lengthWeeks`. A block not started yet, or no active block: nothing |
| **Workout count** | Count of the owner's `LoggedSession` rows with `status = complete` (planned and Wing-It; no cardio, no in-progress), exactly B's `ProfileCountsDto.workouts`. Zero: nothing |

Every value moves the moment the owner's history or plan changes (editing, correcting, finishing a workout; activating or archiving a block). Nothing is stored or cached; the second invariant holds.

### 6.4 Writes, `privacy_chosen_at`, export, deletion

- **Writes:** `setVisibility(account, category, visibility)` updates one column on the acting account's own `profiles` row through `account.db.profile.update` (scoped). Absolute: the same call twice leaves the same state.
- **`privacy_chosen_at`** (27C RD-14): set to now when a visibility write **changes** a value (mirroring `updateMySocial`'s rule that only a changed value counts); unchanged on a repeat. The migration sets nothing (RD-C-15).
- **Export:** `export.ts` already exports the whole `profile` row, so the three fields appear under `profile` as `recentBestsVisibility`, `currentBlockVisibility`, `workoutCountVisibility`. A test pins it (§15). No showcase is exported (it is derived).
- **Deletion:** the columns go with the profile row (`deletion.ts`'s `Profile` step). No new step. `deleteSocialRowsFor` is unchanged.
- **RLS:** no new table. A test confirms `profiles` still has RLS enabled and the anon Data API returns nothing (the shipped RLS test, extended to read the new columns).
- **Admin:** the admin area reads explicit profile fields; it never selects the new columns, and no admin view shows them (RD-C-40).

## 7. Shared package (`packages/shared/src/`)

### 7.1 Words: `profile/visibility-copy.ts` (new) and rewritten lines

`VISIBILITY_COPY` holds every new word of design §6 (section labels, the three rows' titles and descriptions, the segment labels, the footer note in two parts, "See what friends see", "Saving…", "Saved", "Couldn't save. Try again.", "Couldn't load what you show friends.", "Shown by {name}", "New best set", "In the last 30 days", `currentBlockSub(w, of)`, `workoutCount(n)`, "Finished in total", `shownBecause(name)`, "What friends see", "Change", the nothing-shown note, "Choose what friends see", and the two read-failed lines).

**Lines that become wrong, and their replacements** (RD-C-30):

| Constant | Today | C |
|---|---|---|
| `PROFILE_COPY.privacyLine(name).rest` | "Friends see a name, username and bio. Workouts, records, plans and gyms are never shown, even to friends." | "Friends see a name, username and bio, and only what each person chooses to show. Weights, gyms, goals and plans are never shown." |
| `PROFILE_COPY.incomingNote(name)` | "{name} wants to be friends. Accepting shares nothing about your training." | "{name} wants to be friends. Friends see only what you choose to show them." |
| `PROFILE_COPY.ownerNote.rest` | "Friends see your name, username and bio." | "What friends see is shown above." (desktop variant "…shown here.") |
| `PROFILE_COPY` no-friends body (`copy.ts` line "Friends can send each other workouts and blocks. Training always stays private.") | as quoted | "Friends can send each other workouts and blocks, and see only what each of you chooses to show." |
| `SETTINGS_COPY.privacyIntro` | "…and the name and bio you add here. Never your training." | "What other Overload users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below." |
| Tour `friends` step body (`tour/content.ts`) | "Find people by username and accept requests. Being friends shares nothing about your training." | "Find people by username and accept requests. Friends see only what you choose to show them." |
| Help: `sharing.ts` (`add-friends` summary; `what-friends-can-see` summary and two paragraphs; `your-profile` callout), `privacy.ts` (`what-overload-keeps`) | "…nothing about your training" / "Friends never see them." | Design §17's words (PR 4) |
| Release note B entry (`release-notes/entries.ts`, provisional) | "…Friends still never see your training." | "…Friends see only what you choose to show them." |
| Privacy policy (`app/(marketing)/privacy/page.tsx`, "Who we share it with") | "No other Overload account can see your data." | Proposed in RD-C-34; owner approval required before Production |

Every new and changed iPhone string passes `assertIphoneWords` (A6).

### 7.2 `profile/showcase.ts` (new, pure)

```ts
export const SHOWCASE_CATEGORIES = ["recent_bests", "current_block", "workout_count"] as const;
export type ShowcaseCategory = (typeof SHOWCASE_CATEGORIES)[number];
export const SHOWCASE_BESTS_MAX = 4;
export const SHOWCASE_BESTS_WINDOW_DAYS = 30;
/** Path segment ↔ category: "recent-bests" ↔ "recent_bests", etc. */
export function categoryFromPath(segment: string): ShowcaseCategory | null;
/** The fixed order the UI renders: recent_bests, current_block, workout_count. */
export function isShowcaseEmpty(s: ShowcaseDto): boolean;
/** recentBests ordering and cap (§6.3 steps 4–6), pure over {exerciseName, dateIso}. */
export function pickRecentBests(rows: { exerciseName: string; dateIso: string }[]): { exerciseName: string }[];
/** B's clamped week arithmetic, null before the start date. */
export function blockWeek(startIso: string, lengthWeeks: number, todayIso: string): number | null;
```

### 7.3 `contracts/visibility.ts` (new)

```ts
import type { ProfileVisibilityValue } from "../enums";

/** `GET /me/visibility`, and the answer of `PUT /me/visibility/{category}`. */
export type VisibilitySettingsDto = {
  recentBests: ProfileVisibilityValue;
  currentBlock: ProfileVisibilityValue;
  workoutCount: ProfileVisibilityValue;
};

/** `PUT /me/visibility/{category}` body. Absolute; safe to retry. */
export type SetVisibilityRequestDto = { visibility: ProfileVisibilityValue };

/**
 * `GET /me/showcase` and `GET /people/{username}/showcase` (Overload 2.0 C).
 * A key is present only when its owner shows it to friends AND it has
 * something to show; `{}` otherwise. No id, weight, reps, date, gym or Pro
 * value exists in this type, and none may be added without a new privacy
 * review (pinned by social-privacy-guards.test.ts).
 */
export type ShowcaseDto = {
  /** 1–4 library lifts, newest new best first. Names only. */
  recentBests?: { exerciseName: string }[];
  /** The active, started block. */
  currentBlock?: { name: string; week: number; weeks: number };
  /** Finished workouts, all time; ≥ 1. */
  workoutCount?: number;
};

export const MY_VISIBILITY_PATH = "/me/visibility";
export const MY_SHOWCASE_PATH = "/me/showcase";
```

`ProfileDto`, `PersonDto`, `MySocialDto`, `InvitationSummaryDto` and `ProfileSummaryDto` are **unchanged** (RD-C-19, RD-C-20).

### 7.4 `design/icons.ts` (additive)

`shownToFriends: { lucide: "eye", sf: "eye" }` (RD-C-42). The shipped map test checks the Lucide name is canonical.

## 8. Server functions (web, `apps/web/src/lib/`)

### 8.1 `profile/showcase.ts` (new, server-only)

```ts
/** The owner's facts for the given categories, on the OWNER's scoped client. Read-only. */
export async function showcaseFacts(
  owner: Account,
  categories: ReadonlySet<ShowcaseCategory>,
): Promise<ShowcaseDto>;

/** The acting account's own visibility. */
export async function getMyVisibility(account: Account): Promise<VisibilitySettingsDto>;

/** Absolute write of one category; sets privacyChosenAt when the value changes. */
export async function setVisibility(
  account: Account,
  category: ShowcaseCategory,
  visibility: ProfileVisibilityValue,
): Promise<VisibilitySettingsDto>;

/** What friends see, for the You preview: own settings, own rows, the same projection. */
export async function getMyShowcase(account: Account): Promise<ShowcaseDto>;
```

`showcaseFacts` runs, only for the categories asked and in parallel, on `owner.db`:

1. `recent_bests`: `loggedSession.findMany({ where: { status: "complete", scheduledFor: { gte, lte } }, select: { id, scheduledFor } })`, then `newBestSetsFor(owner, ids)`, then `exercise.findMany({ where: { id: { in }, userId: null }, select: { id, name } })` (library only; the scoped client's library-read rule), then `pickRecentBests`.
2. `current_block`: `mesocycle.findFirst({ where: { status: "active", startDate: { not: null, lte: today } }, select: { name, startDate, lengthWeeks } })`, then `blockWeek`.
3. `workout_count`: `loggedSession.count({ where: { status: "complete" } })`.

It never: writes (no `create`, `update`, `delete`, `upsert`, `$executeRaw`, `$transaction` with writes); imports `@/lib/db`; resolves an entitlement or calls `getExerciseListCalls`, `requireCapability`, `computeEntitlement`, a trend, a call or an ungated progression builder; selects a weight, rep, gym, goal, session or date into its result. The result is built field by field (no spread of a row).

`getMyShowcase(account)` = `showcaseFacts(account, categoriesSetToFriends(getMyVisibility(account)))`. It reads only the acting account.

### 8.2 `data/social-access.ts` (the only cross-account decision)

```ts
/**
 * Overload 2.0 C: what `username` shows the actor, or null when the actor may
 * not see that person at all (null exactly when resolvePerson is null, so a
 * caller answers not_found identically). `{}` for every relationship but
 * accepted friends, and for a friend who shows nothing.
 */
export async function friendShowcase(account: Account, username: string): Promise<ShowcaseDto | null>;
```

Steps, on every call:

1. `resolvePerson(account, username)` (with the §8.3 fix). Null → return null.
2. Relationship other than `friends` (including `self`, `blocked`, `incoming`, `outgoing`, `none`) → return `{}`.
3. One fixed SQL statement on `profiles` and the social tables re-checks the grant and reads the owner's choices in one row: the owner is `status = active` with a username; the actor is `status = active`; an accepted `friendships` row joins them; `NOT EXISTS` a `user_blocks` row either way; and it returns `recent_bests_visibility`, `current_block_visibility`, `workout_count_visibility` and `time_zone`. No row → return `{}`.
4. Categories = those whose value is `'friends'`. None → return `{}` (no training read happens).
5. `ownerAccount(personId, timeZone)` — a private function, the only place in this module that calls `createAccountClient` — and `showcaseFacts(owner, categories)`.
6. Return the result projected again through a key allowlist (`recentBests[].exerciseName`, `currentBlock.{name,week,weeks}`, `workoutCount`), so nothing else can pass through even if `showcaseFacts` changed.

`social-access.ts`'s own SQL still names only `profiles`, `friendships`, `user_blocks` and `share_invitations` (the shipped guard holds unchanged). Every training read is `showcaseFacts` on the owner's scoped client. The grant check (step 3) and the facts read (step 5) are separate statements; a friendship ended in the milliseconds between them can let one last answer through (RD-C-37).

### 8.3 `resolvePerson`: the block and suspension fix (RD-C-22)

```ts
if (!row || !row.username) return null;
if (row.userId === me) return self;
// Overload 2.0 C (RD-C-22, B RD-B-95): the actor's own block is answered
// first, whatever the other account's status, blocks or search setting, so
// Blocked accounts and the profile always agree. No bio in this state.
if (row.iBlocked) {
  return { personId: row.userId, username: row.username, displayName: row.displayName,
           bio: null, relationship: "blocked", canSend: false, policyRefuses: false };
}
if (!row.active || row.blockedMe) return null;
// … shipped rules unchanged …
```

Consequences, each pinned by a test (§14.3):

- A blocked account that blocks back, is suspended, or turns search off reads `blocked` with exactly the same keys and values as one that did nothing (bio `null` in every case).
- The blocked view never had training data and still has none; `canSend` is false (the shipped "Unblock @x to send them workouts." refusal is unchanged in `sendInvitation`).
- Unblock (`unblockByUsername`) works for a suspended account (it joins by username only, unchanged).
- A deleted account's rows are gone with it: it leaves Blocked accounts and reads not found (RD-C-23).

`listRelationships`' blocked list is unchanged: it already lists every account the actor blocked, whatever its status, so the two views now agree.

### 8.4 `api/mobile/visibility.ts` (new)

`readMyVisibility(account)`, `putVisibility(account, segment, request)` (body limit 256 bytes; unknown segment → 404 `not_found`; a value other than `only_me`/`friends`, including `public`, → 400 `validation_error` with `details.visibility`), `readMyShowcase(account)`, `readFriendShowcase(account, username)` (null → the same `not_found` error `readProfile` throws, byte-identical body: `SOCIAL_COPY.notFound`).

### 8.5 `app/(app)/settings/privacy/actions.ts` (new action)

`setVisibilityAction(category: unknown, visibility: unknown)`: `requireAccount()` first, then `categoryFromPath`-style validation of both arguments (anything else → the shipped `validation_error` result), then `setVisibility(account, …)`, then `revalidatePath("/settings/privacy")` and `revalidatePath("/you")`. The account is always the session's; no argument can name an account.

### 8.6 Unchanged and reused

`getProfile` and `ProfileDto`; `searchPeople` (still excludes blocks either way); `listRelationships`; `eligibleToSend`; `sendInvitation`; every friend, block and invitation write; `getProfileSummary`; `newBestSetsFor`; `updateMySocial` (it never reads or writes the new columns).

## 9. Mobile API (`/api/mobile/v1`)

### 9.1 New

| # | Endpoint | Answer | Notes |
|---|---|---|---|
| E1 | `GET /me/visibility` | 200 `VisibilitySettingsDto` | The `mobileRoute` pipeline: bearer verified with `getUser`, 401 `unauthorized`, 403 `account_suspended`, 426 `upgrade_required`; the account comes only from the token |
| E2 | `PUT /me/visibility/{category}` | 200 `VisibilitySettingsDto` | `category` ∈ `recent-bests`, `current-block`, `workout-count`; body `SetVisibilityRequestDto`. Absolute natural-key write: a retry or a duplicate leaves the same state, so no `Idempotency-Key` (CLAUDE.md: absolute edits are safe to retry) |
| E3 | `GET /me/showcase` | 200 `ShowcaseDto` | Own preview; no query parameters (any is ignored) |
| E4 | `GET /people/{username}/showcase` | 200 `ShowcaseDto`, or 404 `not_found` | 404 exactly when `GET /people/{username}` is 404, with an identical body. `{}` for every non-friend relationship |

All four join `tests/support/mobile-endpoints.ts` and the isolation registry. None resolves an entitlement.

### 9.2 Reused unchanged

`GET /people/{username}` (same keys; for an account the viewer blocked, `bio` is now always `null` and the answer is 200 `blocked` instead of 404 when it blocked back or was suspended), `GET|PATCH /me/social`, `GET /friends`, every relationship and invitation route.

### 9.3 Compatibility (RD-C-43)

- Builds 1.0.0 (2) to (5) and dev build 0.1.0 (4) never call E1–E4. They keep working, and simply never show a friend's showcase. A lifter using only an old build can't change their visibility (it stays Only me unless set on the web).
- `PATCH /me/social` ignores unknown keys (shipped parser) and never touches the new columns, so an old build that sends every field on save (1.0.0 (2), (3)) can never reset or expose a category.
- The only change an old build can observe: `GET /people/{x}` for an account the viewer blocked that later blocked back or was suspended answers 200 `blocked` (bio `null`) instead of 404. Both shapes already exist in every build; `bio` is nullable in every build.
- No staging OTA of C is published to an older runtime; C targets the current staging development build's runtime (no fingerprint change, §12).

## 10. Web UI (`apps/web/src/`)

### 10.1 Routes

| Route | Change |
|---|---|
| `app/(app)/settings/privacy/page.tsx` | Adds `getMyVisibility` (caught separately: on failure the section renders its read-failed line, never controls) and renders `VisibilitySection` between the form's search block and its sharing block (design §6.1); intro from the new `privacyIntro` |
| `app/(app)/settings/privacy/actions.ts` (new) | `setVisibilityAction` (§8.5) |
| `app/(app)/people/[username]/page.tsx`, `read-person.ts` | When the resolved relationship is `friends`, also calls `friendShowcase` (caught separately → the section's error line) and passes the `ShowcaseDto` to `PersonProfile`. `canSend` still stops at the server (RD-B-42) |
| `app/(app)/you/page.tsx` | Adds `getMyShowcase` (its own `<Suspense>` boundary and error line, like B's Workouts panel) and renders `WhatFriendsSee` (design §6.3) |

### 10.2 Components

Design §13: `components/social/visibility-section.tsx` (client island: three shadcn `RadioGroup`-semantics segmented controls on the Layered `segmented-control`, optimistic, calling the server action, `role="status"`), `components/profile/showcase-section.tsx` (server component, takes `ShowcaseDto` and a display name only), `components/profile/what-friends-see.tsx`, notes in `components/profile/notes.tsx` (`ShownBecauseNote` added; words from §7.1). `PersonProfile` accepts `ProfileDto | PersonDto` plus an optional `ShowcaseDto`, nothing else about the person (extends B's type-level guard).

### 10.3 Tests in place

`tests/unit/deliberate-absences.test.ts` and the protected-route test cover the new action; the gallery (`/dev/design-system`) gains `VisibilitySection`, `ShowcaseSection` (full and each single category) and the three notes in both themes (baselines regenerate, §17).

## 11. iPhone UI (`apps/mobile/src/`)

| Area | Change |
|---|---|
| `api/visibility.ts` (new) | `useMyVisibility()` (`GET /me/visibility`, key `["visibility"]`); `useSetVisibility()` (`PUT`, optimistic update of `["visibility"]`, rollback on error, then invalidates `["visibility"]` and `["my-showcase"]`); `useMyShowcase()` (`GET /me/showcase`, key `["my-showcase"]`, `staleTime: 0`); `useShowcase(username, { enabled })` (key `["showcase", username]`, `staleTime: 0`) |
| `api/social.ts` | `useInvalidateSocial` (every relationship write) also removes `["showcase"]` queries, so an unfriended or blocked person's section disappears at once |
| `api/training.ts`, `api/library.ts` | `markDerivedStale` and the block writes add `["my-showcase"]` beside `["profile-summary"]` (B RD-B-52's invalidation points) |
| `social/VisibilitySection.tsx` (new) | Design §6.1 in `MyProfileScreen`, outside the form's Save, as a `GroupedList` with header and footer; `ui/SegmentedControl`; announcement and haptics |
| `profile/ShowcaseSection.tsx`, `profile/WhatFriendsSee.tsx` (new) | Design §6.2, §6.3 |
| `social/PersonScreen.tsx` | `useShowcase(username, { enabled: relationship === "friends" })`; renders the section; the new privacy line; the blocked state shows no bio |
| `profile/ProfileScreen.tsx` | `WhatFriendsSee` above the owner note; pull to refresh refetches `["my-showcase"]` |
| `profile/Notes.tsx` | Words from §7.1; `ShownBecauseNote` |

Tests (§15) include `apps/mobile/tests/visibility.test.tsx`, `showcase.test.tsx` and the invalidation pins.

## 12. Backward compatibility, OTA and build impact

- **API:** additive (§9.3).
- **iPhone:** JavaScript only. `eye` is a system SF Symbol; no native module, font, permission, `app.config.ts` or `tokens.ts` change, so no fingerprint change. Delivery: the staging OTA channel on the current staging development build's runtime. No new development build (RD-C-42).
- **Web:** URLs unchanged; one new server action.
- **Database:** `9z` on `overload-dev` only. Staging web code that selects the new columns must not deploy before `9z` is applied there (§16 gate order).
- **Production:** nothing; the runbook holds the owner's later steps.

## 13. Authorization and privacy

**Rules, each enforced on the server on every request:**

1. **Identity.** `requireAccount()` on the web; the bearer token on the API. A username only selects a target, through `resolvePerson`.
2. **Who may receive a showcase:** an active viewer and an active owner with a username, joined by an accepted friendship, with no block either way. Checked in `social-access.ts` only (§8.2 steps 1–3).
3. **What:** only categories the owner set to `friends`, only the §6.3 fields, projected twice (`showcaseFacts`, then the allowlist).
4. **Where it is read from:** the owner's rows only, through the owner's scoped client, by a read-only module.
5. **Not-found sameness:** `friendShowcase` is null exactly when `resolvePerson` is null; E4's 404 body equals `GET /people/{username}`'s. Missing, hidden, suspended and blocking accounts are indistinguishable; an account the viewer blocked always reads `blocked`.
6. **No settings leak:** no endpoint returns another account's visibility values. A viewer learns only what is shown; off and empty are the same answer.
7. **No Pro leak:** no plan is resolved for either side; no Pro value (best e1RM, rep records, calls, trends) is read by `showcaseFacts`.
8. **Personal data:** no first or last name, email, gym, date, weight or id in a `ShowcaseDto`; logs name no account, username or value (the shipped `logViewFailure` form).
9. **Storage:** nothing derived is stored; three choices are stored on the owner's own row.

**Threat model (for the security reviews).**

| Threat | Defence | Test |
|---|---|---|
| A non-friend (requester, recipient, stranger, blocked, blocking) reads a category | §8.2 steps 2–3 | §14.1 matrix |
| A friend reads a category the owner left Only me | §8.2 step 4 | §14.1 matrix |
| A friend reads more than the category's fields (weights, dates, gyms, custom names, session names) | Library-only names, field-by-field build, allowlist projection, DTO type | §14.2 canary mode 3, §14.4 key pins |
| A third account's data leaks through the owner's read | Owner's scoped client | §14.1 "third account" case |
| A suspended owner or viewer | Step 3 status checks; pipeline 403 | §14.1 |
| Probing which accounts exist via E4 | Null ⇔ `resolvePerson` null; identical 404 | §14.1, §14.2 |
| Detecting a block-back or suspension via Blocked accounts | §8.3 | §14.3 |
| An old build re-exposing or resetting a setting | Separate endpoint; `PATCH /me/social` ignores unknown keys | §14.5 |
| Pro value to a Free account | No entitlement read; no Pro reader imported | §14.4 guard, §14.1 Free/Pro sameness |
| Account id from input | None accepted; the action and routes take only a category, a value and a username | §14.5, guard |
| A future field added to `ShowcaseDto` without review | Key-set pin and guard comment | §14.4 |

## 14. Isolation and privacy tests (adversarial)

All in `apps/web/tests/integration/isolation/` unless noted; they run with `npm test`'s integration project on the local test database.

### 14.1 The visibility matrix (`friend-showcase.int.test.ts`, new)

**World:** owner A with finished workouts in the window and before it, new bests on two library lifts and on one custom lift ("Canary Press"), a machine new best at a gym, an active started block, a draft block and an archived one, completed goals, cardio. Viewers: B (accepted friend), C (incoming request to A), D (A requested D), E (stranger), F (A blocked F), G (G blocked A), H (A and H blocked each other), S (A's friend, suspended), X (a friend of B only, never related to A). A third account Z with its own training data and a friendship with A, used to prove Z's rows never appear in A's showcase.

**For each of the 2³ settings of A's three categories,** as each viewer, through E4 and `friendShowcase`:

- B gets exactly the categories set to `friends` that have content, with the §6.3 values; nothing else.
- C, D, E (A discoverable) and X get `{}` with 200 (they resolve) or 404 identical to a missing username (they don't), exactly as `GET /people/{A}` answers them; never a category.
- E with A private, F, G, S-as-viewer (403 by the pipeline), and a missing username get the not-found answer.
- H (mutual block) and F's view of A: not found; A's view of F and H: `{}` (blocked), 200.
- A's own E4 for A's username: `{}` (self); A's E3 equals what B receives.
- A suspended: B gets 404, identical to missing.

**Lifecycle:** unfriend → B's next read is `{}`; block → 404 (for the blocked) or `{}` (for the blocker); A turns a category off → B's next read lacks it; A archives the block → `currentBlock` disappears; a new best older than 30 days in A's time zone (frozen clock across midnight) → gone; a custom lift's new best → never present; the fifth-newest library best → not present.

**Free/Pro sameness:** B's answer and A's E3 are byte-identical with A Free, A Pro, B Free, B Pro, and with the entitlement read made to fail on either side.

**Third account:** Z's sets, blocks and counts never change A's showcase and never appear in it; A's answer is computed by a client scoped to A only (asserted by running the read with Z's rows changed in between).

### 14.2 The canary sweep, third mode (`friend-canary.int.test.ts`)

B's sweep runs a third time with **A showing all three categories to friends**. The canary world gains an active block named "Canary Block" (B's world already has one) and a library-lift new best inside the window. Assertions:

- For C to G (and H, S added to the world), every assertion of B's sweep holds unchanged: no "Canary", no "7731", no A ids, no A counts, through every `GET` route (now including E1–E4) and the web reads (now including `friendShowcase`, `getMyShowcase`).
- For B: "Canary Block" and A's workout count appear **only** in B's E4 answer and `friendShowcase(B, A)`, at exactly `currentBlock.name` and `workoutCount`; nowhere else. "Canary Press" (custom), "Canary Gym", "Canary Session", "Canary Rowing", 7731.25, 13, 587 and every A id never appear in any of B's answers, E4 included.
- The positive control: as A, E3 contains "Canary Block" (the detectors work).
- With A showing nothing (modes 1 and 2), every E4 answer is `{}` or the not-found body, and B's sweep is byte-identical to B's shipped expectations.

### 14.3 Block and suspension fix (`social.int.test.ts`, extended; `friend-canary.int.test.ts`)

- A blocked F; F then blocks A: `GET /people/F` as A → 200, keys `username`, `displayName`, `relationship: "blocked"`, `bio: null`, `canSend: false`; equal to the answer before F blocked back.
- A blocked F; F is suspended: the same answer. F reactivated: the same answer.
- A blocked F; F turns discoverability off: the same answer.
- A blocked F who has a bio: the answer has `bio: null`.
- In every case F is in A's `GET /friends` `blocked` list, and `DELETE /blocks/F` succeeds.
- After unblock, F (blocked A, or hidden and unrelated) → 404 identical to missing.
- A deleted account A had blocked: gone from the list, 404.
- `sendInvitation` to F still answers the shipped "Unblock @f to send them workouts." refusal.
- B's existing cases (F, G) keep their pinned answers except the ones this fix changes by design, which are updated with a comment citing RD-C-22 (B RD-B-50 allowed `resolvePerson` to change only through a privacy review; this is that review).

### 14.4 Guards (`apps/web/tests/unit/social-privacy-guards.test.ts`, extended)

- `social-access.ts`'s SQL still names only `profiles`, `friendships`, `user_blocks`, `share_invitations` (unchanged guard).
- `social-access.ts` calls `createAccountClient` exactly once, inside `ownerAccount`, and `ownerAccount` is called only by `friendShowcase`. No other file under `src/lib/data/` gains a `createAccountClient` call (the allowlist: `account.ts`, `account-db.ts`, `operator.ts`, `email-verification.ts`, `social-access.ts`).
- `showcaseFacts` is imported only by `social-access.ts` and `lib/profile/showcase.ts`.
- `lib/profile/showcase.ts` contains no write (`create`, `update` except inside `setVisibility`'s one `profile.update`, `delete`, `upsert`, `$executeRaw`, `$queryRaw`), no `@/lib/db`, and none of `getExerciseListCalls`, `requireCapability`, `computeEntitlement`, `resolveRequestEntitlement`, `checkPlan`, `gatherRows`, `describeScope`, `getExerciseProgression`.
- The serialized key sets: `ShowcaseDto` ⊆ {`recentBests`, `currentBlock`, `workoutCount`}; `recentBests[]` = {`exerciseName`}; `currentBlock` = {`name`, `week`, `weeks`} (built from fixtures through `showcaseFacts` and `friendShowcase`). `ProfileDto`, `PersonDto`, `InvitationSummaryDto`, `MySocialDto` equal the shipped sets.
- No file under `app/(app)/people/**`, `components/social/**`, `components/profile/**` or `apps/mobile/src/{social,profile}/**` reads `canSend` (B) or any field of a person outside `ProfileDto | PersonDto | ShowcaseDto`.
- `setVisibilityAction` calls `requireAccount()` before using an argument, and passes the session account.

### 14.5 Writes and compatibility (`visibility.int.test.ts`, new)

- E2 sets only the acting account's column; another account's columns never move; a username, id or `userId` in the body is ignored.
- Repeat PUT: same state, `privacyChosenAt` unchanged on the repeat, set on the first change.
- `public`, `""`, a number, an array → 400 `validation_error`; an unknown segment → 404.
- `PATCH /me/social` with every field a 1.0.0 (2) build sends, plus stray `recentBestsVisibility: "friends"`: the three columns stay as they were.
- Migration: on a fresh database every existing and new profile has all three `only_me`; `privacy_chosen_at` unchanged by `9z`.
- Export contains the three fields under `profile`; deleting the account leaves no row (the shipped deletion test extended).
- RLS: `profiles` still enabled with no policies; the anon Data API returns nothing for `profiles` including the new columns.

### 14.6 Mobile API registry (`mobile-api.int.test.ts`)

E1–E4: `accountEndpointMatrix` (401, 403 suspended, 426, a deleted account's token) and isolation blocks (another account's settings never read or changed).

### 14.7 Existing suites kept green

`social.int.test.ts`, `sharing.int.test.ts`, `profile-summary.int.test.ts`, `send-to-person.int.test.ts`, `exercise-history.int.test.ts`, `account-deletion.int.test.ts`, `export.int.test.ts`, `profile.int.test.ts`.

### 14.8 Coverage registry

No new owned model (`profiles` is). `coverage.ts`'s header gains: "Overload 2.0 C (Granular Social Privacy): no new owned model; Profile gains three visibility columns (9z). friend-showcase.int.test.ts proves only an accepted, unblocked, active friend receives a category, only when its owner chose Friends, only the allowed fields, read on the owner's scoped client; friend-canary.int.test.ts runs a third mode with every category shown; visibility.int.test.ts proves the settings are the acting account's own; mobile-api.int.test.ts covers the four endpoints."

## 15. Testing (beyond §14)

**Shared unit** (`apps/web/tests/unit/`): `showcase.test.ts` (`pickRecentBests` order, ties, cap 4, dedupe by latest date; `blockWeek` before start, week 1, mid, clamp at the end; `categoryFromPath` round trip and rejection; `isShowcaseEmpty`); `visibility-copy.test.ts` (words pinned to design §6; every string passes `assertIphoneWords`); the enum parity test; the icon-map test.

**Server integration** (`apps/web/tests/integration/showcase.int.test.ts`): §6.3 definitions one by one (window edges in the owner's time zone, a deload-week workout, a first performance, a machine new best at one gym, Wing-It counted, cardio not); computed on read (edit a set so a best is no longer new → it disappears; archive the block → gone).

**Web:** component tests for `VisibilitySection` (radiogroup keys, optimistic change, failure rollback and banner, read-failed state shows no control), `ShowcaseSection` (each category alone, all, none), `PersonProfile` (section only for friends; the shown-because note replaces the privacy line; blocked without bio), `WhatFriendsSee` (shown, nothing, error).

**iPhone** (`apps/mobile/tests/`): `visibility.test.tsx` (segments, optimistic save, rollback, announcement), `showcase.test.tsx` (friend section requested only for friends; never for other relationships; error line; blocked without bio), invalidation pins (`useInvalidateSocial` clears `["showcase"]`; `markDerivedStale` marks `["my-showcase"]`), the rendered-text purchase-word scan.

**Not run by an unattended run:** device checks (VoiceOver, Dynamic Type, haptics, the segmented control's feel). Reported as unverified.

## 16. Slicing and gates (reviewable PRs into `staging`)

| PR | Content | Tests | Clients | Gate |
|---|---|---|---|---|
| 1. Contracts, migration, server, API, block fix | §6, §7 (contracts, `showcase.ts`, enum, icon, words with no UI using them), §8, §9, the `resolvePerson` fix | §14 (all), §15 shared unit and server integration | API | **Security review 1** (below), then `9z` applied to `overload-dev`, then merge |
| 2. Web | §10, copy changes on web surfaces | Web component tests, gallery baselines | Web | Independent review; `overload-visual-review` |
| 3. iPhone | §11 | iPhone tests, words scan | iPhone | Independent review; staging OTA |
| 4. Guidance and closeout | Help (design §17), tour words, release notes (new entry and B's reworded line), privacy-policy wording (RD-C-34), the `CLAUDE.md` amendment (§20), the `overload-design-system` amendment (§21), coverage header | Help catalogue and link tests, tour registry test, release-note test, privacy-policy test | Both | **Security review 2** (whole phase on staging) before merge |

**Order:** PR 1 merges first; `9z` must be on `overload-dev` before PR 1's merge deploys staging web. PRs 2 and 3 are independent. PR 4 is last.

**Security review 1** (a separate reviewer agent given the code, not this spec's conclusions, plus this checklist): every row of §13's threat model has a defence in code and a passing test; `friendShowcase` is the only path to another account's facts; the owner client is scoped and read-only; not-found sameness by byte comparison; the `resolvePerson` change; the migration is additive with defaults `only_me`; RLS unchanged; no Pro import; no id from input; logs carry no personal data. Findings are fixed in PR 1 before `9z` is applied.

**Security review 2:** the same checklist against the merged phase on staging, plus: no UI reads a field outside the DTOs; no screen reveals another person's settings; copy says what is true; the `CLAUDE.md` amendment text matches the code.

Each PR runs lint, typecheck, format, unit, the integration suite where it touches the server, and the build. The migration is never applied to Production by a run.

## 17. Visual acceptance references

From `docs/pitches/overload-2-0/o2-00-design-governance/assets/reference/`, plus `preview.tsx` here:

- binding: `p3s-friend-*`, `p3s-settings-*`, `p3s-states-*` frames 1–7;
- layout only (content per design §14): `p3s-friendOptIn-*`, `p3s-states-*` frame 8.

**Baselines.** The A1 gallery baselines (`apps/web/e2e/visual/__screenshots__/design-system.spec.ts/gallery-{390,768,1024,1440}-{light,dark}.png`) regenerate in PR 2. PR 4 adds a Help article to "Friends and sharing", so the eight `help-public.spec.ts` `help-home-*` baselines and the eight gallery baselines change again (as in B RD-B-140). Signed-in pages are reviewed on `overload-dev` with two befriended dev test accounts at 390, 820 and 1440 px in both themes, not committed. iPhone screenshots come from the simulator where the run can make them; otherwise unverified.

## 18. Acceptance criteria

1. **Default.** Every existing and new account starts with all three categories Only me; no friend sees anything new until its owner chooses.
2. **Settings.** Profile & privacy shows SHOWN TO FRIENDS with three rows and Only me | Friends controls that save at once, roll back on failure, and never render in a guessed state.
3. **Friends only.** Only an accepted, unblocked, active friend receives a category; every other relationship gets `{}` or the identical not-found answer (§14.1).
4. **Fields.** A friend receives library lift names (≤ 4, last 30 days), the active block's name and week, and the all-time count, and nothing else (§14.2, §14.4).
5. **Friend profile.** Shown by {name} appears above Between you only when something is shown; the shown-because note replaces the privacy line; rows open nothing.
6. **You preview.** What friends see equals the friend's view, from the same projection.
7. **Block fix.** An account you blocked always reads as blocked, without bio, whatever it did since; Blocked accounts and the profile agree (§14.3).
8. **No Pro leak.** Answers are identical across Free, Pro and a failed plan check, on both sides.
9. **Compatibility.** Old builds are unaffected; `ProfileDto` and the other shipped DTOs keep their keys.
10. **Computed on read.** No stored showcase; editing history changes the next read.
11. **Copy.** Every line in §7.1's table is updated on both clients and in Help.
12. **Migration.** `9z` is additive, applied to `overload-dev` only, and documented in the runbook for Production.
13. **Reviews.** Security reviews 1 and 2 pass; `CLAUDE.md` and the design-system skill are amended in PR 4 with §20 and §21's text.
14. **Visual.** Every screen passes `overload-visual-review` in light and dark, with no glow, token-only styling and mapped icons.

## 19. Explicit non-goals

Everything in pitch §4; any field in `ShowcaseDto` beyond §7.3; any change to `ProfileDto`; a Public value; a per-friend audience; a stored or cached showcase; a feed or notification of a friend's activity; a change to search, friend, invitation or sharing rules other than §8.3.

## 20. The `CLAUDE.md` amendment (RD-9; applied in PR 4 after security review 2)

Three replacements, verbatim. Nothing else in `CLAUDE.md` changes.

**(a) The opening paragraph.** Replace

> Every lifter has their own account, and no account can see, change, or learn anything about another account's data.

with

> Every lifter has their own account, and no account can see, change, or learn anything about another account's data beyond what that account chooses to show: its profile fields, what it shares, and what it shows its friends (Overload 2.0 C).

**(b) The product boundaries, "No social network", first sentence.** Replace

> **No social network.** No feed, following, comments, messaging, or leaderboards, and no account ever reads another account's data live.

with

> **No social network.** No feed, following, comments, messaging, or leaderboards, and no account reads another account's data live except a friend's opt-in showcase (below).

**(c) The same paragraph.** Replace

> Friendship never grants access to anything; there is no feed, following, messaging, or view of anyone's training.

with

> Friendship grants nothing by itself; there is no feed, following, messaging, or view of anyone's training beyond the showcase. Overload 2.0 C (Granular Social Privacy, migration 9z) lets a lifter show accepted friends, and only them, up to three things, each its own choice and Only me by default: the names of library lifts with a new best set in the last 30 days (never weights, reps or dates), the active block's name and week, and the number of finished workouts. They are computed on every read and never stored, and nothing else is shown: never per-set weights, gyms, goals, plans, sessions, dates, custom exercise names or Pro values, and never to requesters, strangers, blocked or blocking accounts. There is no Public visibility. `src/lib/data/social-access.ts` (`friendShowcase`) is the only code that decides it, checking the friendship, blocks, both accounts' status and each category on every read; it reads the owner's facts only through `showcaseFacts` (`src/lib/profile/showcase.ts`), a read-only module, on a client scoped to the owner. An account the viewer blocked always reads as blocked, whatever it has done since.

## 21. The `overload-design-system` amendment (applied in PR 4)

In "Social surfaces and privacy design":

- Rule 1, third bullet: replace "Until Phase C's privacy spec and security review amend this rule, nothing more is shown. Even then (architecture §7.4), …" with "Phase C (O2-C) adds only the showcase: a friend may see what the owner chose under Shown to friends (library lift names with a new best in the last 30 days, the active block's name and week, the finished-workout count). Nothing else, and never to non-friends, per architecture §7.4."
- Rule 1, second bullet: "It never shows workouts, records, plans, gyms, goals, counts or dates" gains "outside the owner's showcase".
- Rule 3: replace "Only me / Friends / Public; the default is Only me." with "Only me / Friends; the default is Only me. Public is not built (O2-C RD-C-11)."
- Add to rule 4: "An account you blocked always reads as blocked, whatever it has done since (O2-C RD-C-22)."

## Resolved Decisions

| # | Decision | Rationale and authority |
|---|---|---|
| RD-C-1 | **Three categories:** New best sets (`recent_bests`), Current block (`current_block`), Workout count (`workout_count`), each its own choice. | Brief §7 ("prefer… granular visibility") read through §7.4, the most restrictive approved reading; architecture §7.3 Tier 3 names best sets, workout count and current block name as the candidates. |
| RD-C-2 | **Personal bests with weight × reps are not built.** The brief's "personal bests" and the board's "315 × 5" conflict with §7.4's "never per-set weights". The reduced form (RD-C-7) ships; showing numbers needs the owner to amend §7.4 first. Recorded as the phase's one brief-versus-approved-doc conflict and flagged in the PR. | Architecture §7.4 (approved, binding); brief "Do not implement public sharing of detailed training data merely because a UI preview depicts it"; the run's stop rule (safe subset, flagged). |
| RD-C-3 | **No list of completed workouts.** Session names are plan content and workout dates reveal a schedule; the count covers "workout statistics" and "completed workouts". | §7.4 ("never … plans"); design-system social rule 1 (no dates). |
| RD-C-4 | **No block archives or past blocks.** Only the active block's name and week. | §7.4 ("never … plans"); Tier 3 names "current block name" only. |
| RD-C-5 | **No goals reached count, goals or achievements.** Achievements include goal and block names. | §7.4 ("never … goals"). |
| RD-C-6 | **No friends-related information** (friend count, friend lists, mutual friends). A list exposes third parties who chose nothing; a count invites comparison and has little training value. A later pitch may add a count. | First invariant; §7.3 lists "friend count visible to others" as its own decision; brief "where supported". |
| RD-C-7 | **New best sets content:** up to four **library** lift names with a new best set in the last 30 days of the owner's calendar, newest first; no weight, reps, e1RM, date or gym; custom exercises excluded (free text can name a gym or a person). Detection is the shipped Free `newBestSetsFor`. A machine's per-gym best is shown by name only. | §7.4; architecture §9 (new best set is Free); A4's records rule (one formula); design-system rule 5 (no gym locations). |
| RD-C-8 | **Current block content:** the active block's name and week w of L (B's clamp), only once its start date has come; never sessions, split, schedule, deloads or dates. | §7.3 Tier 3 ("current block name"); frame 8 ("Name and week only"); §7.4. |
| RD-C-9 | **Workout count is all-time**, the same number as the owner's own Workouts count; no 30-day window (a rolling window shows when someone stopped training). | B RD-B-4 definition; least exposure. |
| RD-C-10 | **Omission rule:** a category is in the answer only when shown and non-empty; off and empty are the same answer, so a viewer can't tell a setting from an absence. | Design principle 5; social rule 3 ("never infers hidden data"). |
| RD-C-11 | **No Public in this phase.** The enum has `only_me` and `friends`; the UI offers two segments. The shipped search switch remains the only "anyone" lever, and it covers only the shipped profile fields. Adding Public would need its own pitch, review and `CLAUDE.md` amendment. | §7.4 ("never shown to non-friends"); §7.3 ("public profiles: not recommended"); CLAUDE.md product boundaries; README RD-9 ("Public is limited to what that spec allows": nothing). |
| RD-C-12 | **One audience, Friends.** No per-friend lists. | Smallest safe set; no approved doc asks for more. |
| RD-C-13 | **Three enum columns on `profiles`, not a new table.** `profiles` already has deny-all RLS, the scope layer, export and deletion; `discoverable` and `incoming_shares` live there; social-access already reads it. A table would add RLS, scope, deletion and coverage surface for three values. | CLAUDE.md (RLS, deletion, isolation suite); 27B/27C pattern. |
| RD-C-14 | **Migration `9z_profile_visibility`.** `9x` is A3b's (applied to `overload-dev`), `9y` is reserved by A4c (spec RD-U15, not applied anywhere). `9z` is independent of `9y`; Prisma applies by name, so on Production `9x`, `9y`, `9z` apply in order at the coordinated release. If A4c were dropped, `9z` still applies after `9x`. The name after `9z` is not this phase's concern (Owner notes). | `ls prisma/migrations`; A4c spec RD-U15; CLAUDE.md migration ordering. |
| RD-C-15 | **No backfill; `privacy_chosen_at` untouched by the migration** and set only when a visibility write changes a value. | 27C RD-14 semantics; brief "Opt-in visibility is off by default". |
| RD-C-16 | **Export and deletion need no new code**: the export dumps the profile row; deletion removes it. Tests pin both. | `export.ts`, `deletion.ts`; CLAUDE.md data rights. |
| RD-C-17 | **Authorization lives in `social-access.ts` (`friendShowcase`)**; the facts are read by `showcaseFacts` on a client scoped to the owner, built in one private function. `social-access.ts`'s own SQL stays limited to the four social tables. | Task brief; CLAUDE.md (27B: the only cross-account reader); first invariant (scoped reads). |
| RD-C-18 | **No plan is resolved for viewer or owner.** Every showcase value is Free on the owner's own profile; best e1RM, rep records, calls and trends are never read. Answers are identical on every plan and on a failed plan check. | CLAUDE.md (a Free account never receives a Pro result); architecture §9; B RD-B-43. |
| RD-C-19 | **`GET /people/{username}/showcase` is a separate endpoint**; `ProfileDto` stays byte-for-byte B's, and a failed showcase never breaks the profile. Its 404 is the profile's 404. | B RD-B-2 (key pin); mobile rules (additive). |
| RD-C-20 | **Settings are `GET /me/visibility` and `PUT /me/visibility/{category}`**, not fields on `/me/social`: builds 1.0.0 (2) and (3) send every `/me/social` field on save, so a setting there could be reset or re-exposed by a stale echo. | `profiles.ts` comment (review NB4); mobile rules (retry-safe absolute writes). |
| RD-C-21 | **`GET /me/showcase` serves the You preview** through the same projection as a friend's answer. | Design principle 4. |
| RD-C-22 | **The block and suspension fix:** `resolvePerson` answers the viewer's own block first, as `blocked` with username and display name and `bio: null`, whatever the other account did; Blocked accounts and the profile agree. The bio is dropped in every blocked view so the answer can't differ between "did nothing" and "blocked back or suspended". | B RD-B-95 (deferred to this review); first invariant; §7.4 not-found sameness. |
| RD-C-23 | **A deleted account** leaves Blocked accounts and reads not found. Not a leak: its rows are deleted with it (CLAUDE.md deletion), and a freed username is already observable at signup. | CLAUDE.md deletion; `deleteSocialRowsFor`. |
| RD-C-24 | **Non-friends get `{}`, not 404,** when they can open the profile, so E4 reveals nothing the profile doesn't. The iPhone asks only for friends; the web renders only for friends. | §7.4 not-found sameness. |
| RD-C-25 | **Each row saves at once, no confirmation,** outside the shipped form's Save; optimistic with rollback; a read failure shows no control. | Design §6.1; fail closed (A6); the choice is limited, described and reversible. |
| RD-C-26 | **Only me \| Friends segmented controls,** never accent-filled; the Settings row subtitle stays the shipped `privacyLine`. | OD-9's words; design-system "blue is for action"; `p3s-settings-*`. |
| RD-C-27 | **Shown by {name} sits above Between you** on a friend's profile; the shown-because note replaces the privacy line when something is shown; rows open nothing. | `p3s-friendOptIn-*` layout; §7.4. |
| RD-C-28 | **What friends see on You,** after the tabs and before the owner note (desktop: side column). | Task brief ("the You preview"); design principle 4. |
| RD-C-29 | **Board deviations** as design §14 (no weights, no per-lift picker, all-time count, no Proposed chip, segmented controls, no photo row, no glow, names as written). | §7.4; OD-9; OD-15; B RD-B-21. |
| RD-C-30 | **Copy rewritten** as §7.1's table, on both clients and in Help, in the PR that ships each surface (web in 2, iPhone in 3, shared Help, tour and notes in 4; shared constants in 1). | `overload-help-content` ("update them in the same change as any Phase C visibility change"). |
| RD-C-31 | **Help:** new article `show-to-friends` (Friends and sharing); updates to `what-friends-can-see`, `add-friends`, `your-profile`, `profile-privacy`, `what-overload-keeps`. | Design §17; `overload-help-content`. |
| RD-C-32 | **Tour:** no new step; the `friends` step's body changes. | `overload-onboarding` (a step only where warranted). |
| RD-C-33 | **Release note** "Choose what friends see", not significant; B's provisional entry drops "Friends still never see your training." Both are re-dated at Production. | Design §17; B RD-B-137. |
| RD-C-34 | **Privacy policy:** propose replacing "No other Overload account can see your data." with "No other Overload account can see your data, except what you choose to show: your username, display name and bio, the workouts you send, and anything you turn on under Shown to friends, which only your friends see." Implemented on staging in PR 4 with the page's updated date; the owner approves the legal wording before Production. | The policy must stay accurate; legal text is the owner's call. |
| RD-C-35 | **The `CLAUDE.md` and design-system amendments** (§20, §21) land in PR 4, after security review 2, never in this docs PR. | README RD-9; task brief. |
| RD-C-36 | **Four PRs and two security reviews** as §16; `9z` applied to `overload-dev` after review 1 and before PR 1 merges. | Task brief; B §16 pattern; CLAUDE.md migration rules. |
| RD-C-37 | **The check-then-read window is accepted:** the grant check and the facts read are separate statements; a friendship ended in between can let one last answer through, of data the viewer could see a moment earlier. A transaction can't span the viewer's and the owner's scoped clients. | Proportionate; documented for the reviewers. |
| RD-C-38 | **iPhone caching:** `["showcase", username]` and `["my-showcase"]` with `staleTime: 0`; relationship writes clear `["showcase"]`; training and block writes mark `["my-showcase"]`. | B RD-B-52 pattern. |
| RD-C-39 | **No new throttle.** E4 is friend-only and reads at most 30 days of the owner's workouts; the mobile pipeline's existing limits apply. | Proportionate; no scraping surface beyond a friend's own three values. |
| RD-C-40 | **No admin view** of visibility settings or showcases. | CLAUDE.md admin boundary (no training content). |
| RD-C-41 | **Stop-condition check:** no invariant is weakened; the one brief item an approved doc forbids (weights on bests) is resolved by the reduced form and deferral, and flagged; the `CLAUDE.md` boundary change is the README RD-9 amendment, written here and applied after review. | CLAUDE.md stop conditions 1–2; the run's stop rule. |
| RD-C-42 | **OTA-safe:** JavaScript only on iPhone; `eye` added to the icon map (a system SF Symbol). | `overload-design-system` native-build rules; B RD-B-34. |
| RD-C-43 | **Old builds** never call the new endpoints and are otherwise unaffected; the only observable change is the blocked answer of RD-C-22, a shape every build already handles. | Mobile rules (backward compatible). |
| RD-C-44 | **A viewer must be active** (the pipeline's 403 and `requireAccount()`); a suspended owner reads not found. | Shipped suspension rules; §7.4. |
| RD-C-45 | **Names are shown as typed** ("Shown by Jordan Lee"); never a first or last name. | B RD-B-21; §7.4. |

## Open Questions

None blocks implementation. The owner's decisions are listed below.

**Owner notes:**

- **Decisions made on your behalf:**
  - The three categories and exactly what each shows (RD-C-1, RD-C-7 to RD-C-9), and the omission rule (RD-C-10).
  - No Public (RD-C-11); one audience, Friends (RD-C-12).
  - Columns on `profiles`, migration `9z_profile_visibility`, no backfill (RD-C-13 to RD-C-15).
  - Separate settings and showcase endpoints (RD-C-19, RD-C-20); immediate save with no confirmation (RD-C-25).
  - The block and suspension fix, with no bio in any blocked view (RD-C-22).
- **Conflict flagged (brief versus approved doc):** the brief lists "personal bests"; architecture §7.4 forbids per-set weights to friends. C ships lift names only (RD-C-2). **Your decision:** whether friends may ever see a best set's weight × reps. If yes, §7.4 needs your amendment first, then a small follow-up pitch (the `ShowcaseDto` key pin and both security reviews would change).
- **Your decisions for later (not needed for staging):** whether to add a friend count, a 30-day workout count, completed workouts, past blocks, Public, or per-friend audiences; each would be its own pitch and review (RD-C-3 to RD-C-6, RD-C-11, RD-C-12).
- **Privacy policy wording (RD-C-34):** approve or rewrite the proposed sentence before Production.
- **App Store privacy details:** check whether showing data to other users of the app changes your App Store Connect privacy answers before the next TestFlight or store submission (no code change).
- **Migration:** `9z` goes to `overload-dev` in PR 1, after security review 1. **Production is not authorized**; the runbook lists your steps (backup first, then `9x`, `9y`, `9z` in order with the release).
- **Migration naming after `9z`:** the next migration needs a new prefix that sorts after `9z` (for example `9za_…`, which Prisma orders after `9z`); decide the convention before the next one is written.
- **Upstream amendments (not edited by a run):**
  - `phase-3-architecture.md` §7.1, §7.2 and §7.4: note that Phase C shows the showcase to friends; §7.4's "never per-set weights" stays (or changes, per your decision above); the §7.1 table's "Workouts, records… never" row gains "except the showcase".
  - `phase-3-architecture.md` §12 question 8 and §15's checklist item: answered by RD-C-1 (no photo).
  - `docs/planning/prd.md` and `architecture.md`: the social section gains the showcase and `ProfileVisibility`; the data model lists the three `Profile` columns.
  - `docs/planning/pitch-roadmap.md`: the Overload 2.0 row lists C (as README RD-1 asks).
  - `CLAUDE.md` and `overload-design-system`: the exact text is in §20 and §21; PR 4 applies it after security review 2.
- **Linear:** no issues (free-plan limit). The milestone description tracks the docs PR and the four implementation PRs.
- **Device checks** (unverified until you run them on the staging OTA with two `overload-dev` accounts): the segmented controls with VoiceOver and Dynamic Type, the save announcement and haptics, a friend's section at accessibility sizes, the blocked state after the other account blocks back.

## Future considerations

- Weights on best sets, if you amend §7.4 (a new `ShowcaseDto` field behind the same grant and both reviews).
- A friend count, as its own category.
- Per-friend audiences ("Close friends"), if lifters ask.
- Progress cards already let a lifter share a specific number deliberately, outside the app; the showcase stays the in-app, always-current view.
