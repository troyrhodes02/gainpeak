# Overload 2.0 · C — Granular Social Privacy (spec)

**Version:** 1.0 (2026-12-15)
**Status:** Merged into `staging`: docs (#519) and implementation PRs 1 to 4 (#520 to #523). Security review 1 (PR 1) and security review 2 (whole phase, on 6a34e410) both passed. `9z` is applied to `overload-dev` only. The iPhone reached staging through OTAs d77f3a12 (PR 3) and e2c5d206 (PR 4). The owner answered OD-C-1 to OD-C-3 on 2026-12-14 (README OD-16; RD-C-64), and security review 1 passed on PR 1. Owner device and browser checks are pending (owner notes, "Closeout"). Production promotion is part of Overload 2.0 and needs separate owner approval.
**Linear:** milestone "Overload 2.0 — C Granular Social Privacy" (id `1d1d608b-c078-4c05-a2a0-79e8ed1fc461`) in project Overload V1. The workspace is at its free-plan issue limit, so no issue exists; the milestone description tracks progress and commits cite "(O2-C)".
**Pitch:** [pitch.md](pitch.md). **Design:** [design.md](design.md). **UI preview:** [preview.tsx](preview.tsx) (the visual contract; read it before any UI ticket). **Runbook:** [runbook.md](runbook.md).
**Program:**

- [../README.md](../README.md) (OD-8, OD-9, OD-11, OD-15, OD-16, RD-9);
- [../phase-3-architecture.md](../phase-3-architecture.md) §7.1–§7.4 (§7.4 is binding, as amended by OD-16 on 2026-12-14), §9, §12 question 8, §13 Phase C;
- [../program-brief.md](../program-brief.md) §7 "Additional social privacy features" and §11 Phase C;
- the shipped social specs it builds on: Pitch 27B (profiles, friends, blocks, invitations; `social-access.ts`), Pitch 27C (private by default, `privacy_chosen_at`, migration `9w`), Overload 2.0 B ([spec](../o2-b-profile-friends/spec.md): RD-B-2, RD-B-3, RD-B-14, RD-B-42, RD-B-50, RD-B-95), A4 (new-best-set facts, `newBestSetsFor`), A5 (help catalogue, tours), A6 (fail-closed states, iPhone purchase words).

**Client scope:** both (web phone, tablet and desktop; iPhone), plus the mobile API.
**Capability:** Free, every part (RD-C-18). No plan is resolved for the viewer or the owner.
**Migration:** `9z_profile_visibility` (RD-C-14): one enum and three columns on `profiles`, one per category; `overload-dev` only. **Production:** not authorized (runbook). **Billing:** no change.

## 1. Summary

C lets a lifter show accepted friends, and only them, a small **showcase** of exactly three categories, each its own choice and **Only me by default**. The owner approved all three on 2026-12-14 (README OD-16; RD-C-64):

| Category | Owner decision | A friend sees | Never |
|---|---|---|---|
| **New best sets** (`recent_bests`) | OD-C-1: names only; within §7.4 as written | The names of up to four **library** lifts on which the owner set a new best set in the 30 days before today | A weight, reps, e1RM, a date, a gym, a custom exercise name |
| **Workout count** (`workout_count`) | OD-C-2: yes; amends §7.4 for this one count | The number of workouts finished before today | Which workouts, when, what was in them |
| **Current block** (`current_block`) | OD-C-3 (b): week only; narrowly amends §7.4 | "Week 3 of 6" | The block's name, sessions, exercises, split, schedule, deloads, dates, past blocks |

Everything is computed on each read from the owner's own rows, through a **read-only** client scoped to the owner (RD-C-53), after `social-access.ts` has checked, on that request, that viewer and owner are active accepted friends with no block either way and that the owner chose Friends for the category. The grant is checked again after the read (RD-C-59). There is no Public. No shipped response changes shape. The phase also fixes the 27B mutual-block and suspension gap (RD-B-95): an account you blocked always reads as blocked.

## 2. Problem

See [pitch.md](pitch.md) §1. In short: friends can see nothing of each other's training, by design until now; the owner approved opt-in visibility (OD-9) under the strict rules of architecture §7.4; and a shipped 27B gap lets a blocker detect a block-back or a suspension.

## 3. Scope and non-scope

**In scope:** pitch §3. **Out of scope:** pitch §4. The reconciliation of the brief's six areas with §7.4, as the owner resolved it (OD-16):

| Brief area | §7.4 text it meets | C |
|---|---|---|
| Personal bests | "never includes per-set weights" | Lift names only (RD-C-7), confirmed within §7.4 as written (OD-C-1). Numbers are never shown (RD-C-2) |
| Workout statistics | "Counts on your own profile are yours alone" | The all-time workout count to yesterday, under §7.4's OD-16 amendment (OD-C-2). No other count |
| Training blocks and archives | "never includes … plans" | The active block's week only, under §7.4's OD-16 amendment (OD-C-3 b). No name; archives never (RD-C-4) |
| Completed workouts | "never … plans" (session names); dates reveal a schedule | **Not built.** The count is the only workout statistic (RD-C-3) |
| Progress highlights | "never … goals" | Covered by New best sets; goals reached and achievements not built (RD-C-5) |
| Friends-related information | third parties never opted in | **Not built** (RD-C-6) |

**Why lift names meet §7.4 as written (RD-C-47, confirmed by OD-C-1):** §7.4's prohibitions are per-set weights, gyms, goals and plans. A library lift's name says which public-domain exercise someone recently improved on: not a weight, not a gym, not a goal, and not part of their plan (the lift may have been done in Wing-It). §7.3 Tier 3 names "best sets" as an opt-in candidate. §7.1's "Workouts, records … never" row describes what shipped before C.

## 4. What exists (the deltas start here)

| Area | Code | Shipped behaviour |
|---|---|---|
| Social module | `apps/web/src/lib/data/social-access.ts` | The only reader of another account's profile fields and of `friendships`, `user_blocks` and the other side of `share_invitations`. Its SQL names only those four tables (`tests/unit/social-privacy-guards.test.ts`). `resolvePerson` returns null for a missing, inactive or blocking account before it looks at the viewer's own block (the RD-B-95 gap) |
| Profile service | `apps/web/src/lib/social/profiles.ts` | `getMySocial`, `updateMySocial` (sets `privacyChosenAt` only when `discoverable` or `incomingShares` changes value), `getProfile` (→ `ProfileDto`), `findPeople` |
| Owner-only profile reads | `apps/web/src/lib/profile/summary.ts`, `send-sources.ts` | B: `getProfileSummary` (counts, achievements, highlights), owner-only |
| New-best facts | `apps/web/src/lib/progression/logged-exercise-list.ts` | `newBestSetsFor(account, loggedSessionIds, tx?)` → `Map<loggedSessionId, Map<loggedExerciseId, NewBestSetDto>>`; reads on `tx ?? account.db`; Free |
| Scoped client | `apps/web/src/lib/data/account-db.ts` `createAccountClient` | ANDs the `userId` into every read; library `Exercise` read-only |
| Time zones | `packages/shared/src/plan/calendar.ts` `isValidTimeZone` | — |
| Profile table | `apps/web/prisma/schema.prisma` `Profile` (`profiles`) | `discoverable` (default false, 9w), `incoming_shares` (default friends, 9w), `privacy_chosen_at`; RLS enabled, no policies |
| Contracts | `packages/shared/src/contracts/social.ts`, `profile.ts` | `PersonDto`, `ProfileDto` (`username`, `displayName`, `relationship`, `bio`, `canSend`), `MySocialDto`; `ProfileSummaryDto` |
| Enums | `packages/shared/src/enums.ts` | Tuples with a parity test against `Prisma.$Enums` |
| Mobile API | `/me/social`, `/people/{username}`, `/friends`, `/blocks/{username}` … | Every entry in `tests/support/mobile-endpoints.ts` is covered by `tests/integration/isolation/mobile-api.int.test.ts`; the pipeline's per-account rate limit (120 a minute) applies |
| Isolation | `tests/integration/isolation/friend-canary.int.test.ts`, `canary-world.ts`, `profile-summary.int.test.ts`, `social.int.test.ts`, `coverage.ts` | B's sweep: friend, requester, recipient, stranger, blocked, blocking; twice (A discoverable, A private) |
| Settings UI | web `app/(app)/settings/privacy/page.tsx` + `components/social/privacy-form.tsx`; iPhone `app/(tabs)/more/profile-social.tsx` → `social/MyProfileScreen.tsx` | One form, one Save |
| Friend profile UI | web `app/(app)/people/[username]/page.tsx`, `read-person.ts`, `components/social/person-profile.tsx`; iPhone `social/PersonScreen.tsx` | B |
| Export, deletion | `src/lib/accounts/export.ts` (the whole `profile` row), `src/lib/accounts/deletion.ts` (`Profile: tx.profile.deleteMany`) | Profile columns ride both |

## 5. Core concepts

- **Category.** `recent_bests`, `workout_count` and `current_block` (OD-16). Fixed in code; adding one is a new pitch with both reviews.
- **Visibility.** `only_me` or `friends`, per category, per account; `only_me` by default. No `public` (RD-C-11).
- **Showcase.** The projection of the owner's categories that are `friends` and have something to show, as `ShowcaseDto`. Computed on read; never stored or cached.
- **Owner's yesterday.** The day before today in the owner's time zone. Counts and windows end there (RD-C-51).
- **Showcase grant.** The decision, made only inside `social-access.ts`, that a viewer may receive an owner's showcase: both active, the owner has a username, an accepted friendship joins them, and no block either way. Checked before the facts are read and again after (RD-C-59).
- **Owner read scope.** `OwnerReadScope`: an owner id, a validated time zone and a client that is scoped to the owner **and refuses every write, every raw query and every transaction at runtime** (RD-C-53). It is not an `Account`, so the type system keeps it out of every write function. Built only by `ownerReadScope` (for `social-access.ts`) and `selfReadScope` (for the acting account's own preview).
- **Omission rule.** A category is in a `ShowcaseDto` only when it is shown **and** has something to show. Off and empty give the same answer; their timing may differ (RD-C-10, RD-C-52).

## 6. Data

### 6.1 Migration `9z_profile_visibility` (RD-C-13, RD-C-14, RD-C-48)

Hand-written, additive, after `9x_planned_added_exercises` and the reserved `9y_weight_units` (A4c, not applied anywhere yet). `9z` does not depend on `9y`. It adds the three approved categories' columns (OD-16); any further category is a new migration, a new pitch and both reviews.

```sql
-- Overload 2.0 C (O2-C): Granular Social Privacy. HAND-WRITTEN, reviewed.
-- After 9x (A3b) and the reserved 9y (A4c); independent of 9y.
--
-- Additive only. One enum and three columns on "profiles", one per category
-- the owner approved (README OD-16, 2026-12-14). Every existing row gets 'only_me': nothing
-- is shown to anyone until its owner chooses. No backfill, and
-- privacy_chosen_at is not touched (RD-C-60). No new table, so no RLS change:
-- "profiles" keeps RLS enabled with no policies (deny-all to the Data API).
-- Applied to production only by a human, from the runbook, after a backup.
-- ASCII only: the embedded test Postgres runs in WIN1252.

CREATE TYPE "ProfileVisibility" AS ENUM ('only_me', 'friends');

ALTER TABLE "profiles"
  ADD COLUMN "recent_bests_visibility"  "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "workout_count_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me',
  ADD COLUMN "current_block_visibility" "ProfileVisibility" NOT NULL DEFAULT 'only_me';
```

`ADD COLUMN … NOT NULL DEFAULT` with a constant default is metadata-only on Postgres 11+ (no table rewrite, a brief `ACCESS EXCLUSIVE` lock). Reversal is a human step from the runbook; no run drops anything.

**Out-of-order application on `overload-dev` (RD-C-62):** `9z` will be applied there before `9y` exists in the repository. Before applying it, PR 1 proves on the embedded test database that, with `9z` applied, a later-added `9y` is applied by `prisma migrate deploy` and that `prisma migrate status` then reports the history as clean. If Prisma refuses, the run stops and reports (the migration would be renamed, never forced).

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
  workoutCountVisibility ProfileVisibility @default(only_me) @map("workout_count_visibility")
  currentBlockVisibility ProfileVisibility @default(only_me) @map("current_block_visibility")
}
```

`packages/shared/src/enums.ts` gains `PROFILE_VISIBILITIES = ["only_me", "friends"] as const` and `ProfileVisibilityValue`; the enum parity test covers it.

### 6.3 Definitions (computed on read, for one owner)

| Value | Definition |
|---|---|
| **Owner's today** | The calendar date in the owner's `profiles.time_zone`, validated with `isValidTimeZone` (UTC if invalid, RD-C-61); never the viewer's. **`startOfToday`** is the instant that date begins in that zone |
| **Finished before today** | A `LoggedSession` with `status = complete` and `completedAt < startOfToday`; where `completedAt` is null, `performedOn < startOfToday`. This is what keeps anything finished today out of every answer (RD-C-51): `scheduledFor` is the *planned* date, so a missed day logged late today keeps an earlier `scheduledFor` and would otherwise show at once |
| **Recent bests** | (1) The owner's `LoggedSession` rows with `status = complete`, `scheduledFor` in `[today − 30, today − 1]` (30 whole days, ending yesterday) **and** finished before today (RD-C-51). (2) `newBestSetsWith(scope.db, thoseIds, { finishedBefore: startOfToday })` (the shared core of `newBestSetsFor`: the records' rule; a first performance is never a new best; a scheduled-deload week sets none; with `finishedBefore`, the earlier sessions each set is compared against are also only those finished before today, so a workout logged today can neither add nor remove a best). (3) One scoped `loggedExercise.findMany` over the returned logged-exercise ids, selecting `exerciseId`, the session's `scheduledFor` and `exercise { name, userId }` (RD-C-58; `NewBestSetDto` is not changed). (4) Keep **library** exercises (`exercise.userId === null`). (5) One entry per exercise, dated by its latest new-best workout. (6) Order by that date descending, then name ascending (locale-independent `<`). (7) The first four, (8) returned in name order (locale-independent `<`; RD-C-121), as `{ exerciseName }` |
| **Workout count** | Count of the owner's `LoggedSession` rows with `status = complete`, `scheduledFor < today` **and** finished before today (planned and Wing-It; no cardio, no in-progress). Zero: nothing |
| **Current block** | One `mesocycle.findFirst({ where: { status: "active" }, select: { startDate: true, lengthWeeks: true } })` on the owner scope; nothing else is selected, so the block's `name` is never read. A null `startDate` or `startDate > today`: nothing. `week` = `floor((today − startDate) / 7) + 1`, clamped to `1…lengthWeeks`; `weeks` = `lengthWeeks`. No active block: nothing |

Every value moves when the owner's history or plan changes. Nothing is stored or cached; the second invariant holds.

### 6.4 Writes, `privacy_chosen_at`, export, deletion

- **Writes:** `setVisibility(account, category, visibility)` updates one column on the acting account's own row through `account.db.profile.update` (scoped). Absolute: the same call twice leaves the same state.
- **`privacy_chosen_at` stays 27C's** (RD-C-60): it keeps meaning "the lifter chose their search and incoming-share settings", and visibility writes never touch it. The migration sets nothing.
- **Export:** the whole `profile` row is exported, so the three columns appear under `profile` (`recentBestsVisibility`, `workoutCountVisibility`, `currentBlockVisibility`). A test pins it. No showcase is exported (it is derived).
- **Deletion:** the columns go with the profile row (`deletion.ts`'s `Profile` step). No new step.
- **RLS:** no new table. A test confirms `profiles` still has RLS enabled and the anon Data API returns nothing.
- **Admin:** no admin read selects the new columns, and no admin view shows them (RD-C-40).

## 7. Shared package (`packages/shared/src/`)

### 7.1 Words: `profile/visibility-copy.ts` (new) and rewritten lines

`VISIBILITY_COPY` holds every new word of design §6. The rows' words:

| Row | Title | Help (exactly what a friend would see) |
|---|---|---|
| `recent_bests` | New best sets | Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps. |
| `workout_count` | Workout count | How many workouts you've finished, as one number. A workout you finish today counts from tomorrow. |
| `current_block` | Current block week | Which week of your active block you're in, like "Week 3 of 6". Never its name, sessions or exercises. |

Footer note: "**Only me until you change it.** Only your friends see what you turn on, never anyone else, and nothing beyond what each row says."

**Lines that become wrong, and their replacements** (RD-C-30, RD-C-56). None claims something the showcase contradicts:

| Constant | Today | C |
|---|---|---|
| `PROFILE_COPY.privacyLine(name).rest` | "Friends see a name, username and bio. Workouts, records, plans and gyms are never shown, even to friends." | "Friends see a name, username and bio, and only what each person chooses to show them." |
| Shown-because note (new) | — | "**Shown because {name} chose to show it to friends.** Nothing else about their training is shown." |
| `PROFILE_COPY.incomingNote(name)` | "{name} wants to be friends. Accepting shares nothing about your training." | "{name} wants to be friends. Friends see only what you choose to show them." |
| `PROFILE_COPY.ownerNote.rest` | "Friends see your name, username and bio." | "What friends see is shown above." (desktop "…shown here.") |
| `PROFILE_COPY` no-friends body | "Friends can send each other workouts and blocks. Training always stays private." | "Friends can send each other workouts and blocks, and see only what each of you chooses to show." |
| `SETTINGS_COPY.privacyIntro` | "…and the name and bio you add here. Never your training." | "What other Overload users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below." |
| Tour `friends` step body (`tour/content.ts`) | "…Being friends shares nothing about your training." | "Find people by username and accept requests. Friends see only what you choose to show them." |
| Help: `sharing.ts` (`add-friends`, `what-friends-can-see`, `your-profile`), `privacy.ts` (`what-overload-keeps`) | "…nothing about your training" / "Friends never see them." | Design §17's words (PR 4) |
| Release note B entry (provisional) | "…Friends still never see your training." | "…Friends see only what you choose to show them." |
| Privacy policy ("Who we share it with") | "No other Overload account can see your data." | Proposed in RD-C-34; owner approval required before Production |

Every line in this table except the privacy policy exists only in Overload 2.0 staging code (B, A5). Verified with `git grep` at `origin/main`, `e617f30` (the source of build 1.0.0 (5)) and `2f48887`: no installed TestFlight build bundles them. Any build or OTA that carries B's or A5's words must carry C's rewrite too; that is a Production gate (RD-C-57). Every new and changed iPhone string passes `assertIphoneWords` (A6).

### 7.2 `profile/showcase.ts` (new, pure)

```ts
/** The three categories the owner approved (README OD-16). Adding one is a new pitch and both reviews. */
export const SHOWCASE_CATEGORIES = ["recent_bests", "workout_count", "current_block"] as const;
export type ShowcaseCategory = (typeof SHOWCASE_CATEGORIES)[number];
export const SHOWCASE_BESTS_MAX = 4;
export const SHOWCASE_BESTS_WINDOW_DAYS = 30;
export function categoryFromPath(segment: string): ShowcaseCategory | null; // "recent-bests" ↔ "recent_bests", "workout-count", "current-block"
export function isShowcaseEmpty(s: ShowcaseDto): boolean;
/** §6.3 steps 5–7, pure over {exerciseName, dateIso}. */
export function pickRecentBests(rows: { exerciseName: string; dateIso: string }[]): { exerciseName: string }[];
/** The window [today − 30, today − 1] as ISO dates. */
export function bestsWindow(todayIso: string): { fromIso: string; toIso: string };
/** Clamped week, null before the start date. */
export function blockWeek(startIso: string, lengthWeeks: number, todayIso: string): number | null;
```

### 7.3 `contracts/visibility.ts` (new)

```ts
import type { ProfileVisibilityValue } from "../enums";

/** `GET /me/visibility`, and the answer of `PUT /me/visibility/{category}`. */
export type VisibilitySettingsDto = {
  recentBests: ProfileVisibilityValue;
  workoutCount: ProfileVisibilityValue;
  currentBlock: ProfileVisibilityValue;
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
  /** 1–4 library lifts with the newest new bests, in name order (RD-C-121). Names only. */
  recentBests?: { exerciseName: string }[];
  /** Finished before the owner's today; ≥ 1. */
  workoutCount?: number;
  /** The active, started block's week. Never its name (OD-16). */
  currentBlock?: { week: number; weeks: number };
};
```

No key, field or option for a block name exists anywhere (RD-C-65). `ProfileDto`, `PersonDto`, `MySocialDto`, `InvitationSummaryDto` and `ProfileSummaryDto` are **unchanged** (RD-C-19, RD-C-20).

### 7.4 `design/icons.ts` (additive)

`shownToFriends: { lucide: "eye", sf: "eye" }` (RD-C-42).

## 8. Server functions (web, `apps/web/src/lib/`)

### 8.1 `data/owner-read-scope.ts` (new; RD-C-53, RD-C-61)

```ts
import "server-only";
/** A read-only view of ONE account's rows. Not an Account: no write function accepts it. */
export type OwnerReadScope = {
  readonly kind: "owner-read";
  readonly ownerId: string;   // server-only; never serialized
  readonly timeZone: string;  // validated
  readonly db: OwnerReadDb;   // reads only: loggedSession, loggedExercise, exercise, mesocycle
};
/** For social-access.ts only (guard): an owner chosen by the grant. */
export function ownerReadScope(ownerId: string, rawTimeZone: string): OwnerReadScope;
/** For lib/profile/showcase.ts only (guard): the acting account's own rows. */
export function selfReadScope(account: Account): OwnerReadScope;
```

- `db` is `createAccountClient(ownerId)` (or `account.db`) wrapped so that, at runtime, every model operation other than `findUnique`, `findFirst`, `findMany` and `count` on the four allowed models throws `OwnerScopeViolation`, and so do `$queryRaw`, `$queryRawUnsafe`, `$executeRaw`, `$executeRawUnsafe`, `$transaction`, `$extends` and access to any other model. `OwnerReadDb` is the matching structural type (those four methods on those four delegates), so a write does not type-check either.
- `rawTimeZone` passes `isValidTimeZone` or becomes `"UTC"`.
- Being in `src/lib/data/`, it may call `createAccountClient`; the guard pins `ownerReadScope` to one importer (`social-access.ts`) and `selfReadScope` to one (`lib/profile/showcase.ts`).

### 8.2 `progression/logged-exercise-list.ts` (refactor, behaviour unchanged)

`newBestSetsFor(account, ids, tx?)` keeps its signature and answer, and becomes a thin wrapper over a new exported core `newBestSetsWith(db: NewBestReadDb, ids, opts?: { finishedBefore?: Date })`, where `NewBestReadDb` is a structural read-only type (the `findMany` calls it already makes). `OwnerReadDb` satisfies it. The core and everything it calls (`strengthFactsOf`, `newBestOf`, `recordPopulation`, `bestRecordSet`) only read; it never references `getExerciseListCalls`, an entitlement or a call (guard, §14.4). `newBestSetsFor` passes no `finishedBefore`, so its comparison population (every finished session) is unchanged; with `finishedBefore`, the population is limited to sessions finished before that instant (§6.3). Every shipped test of `newBestSetsFor` stays green.

### 8.3 `profile/showcase.ts` (new, server-only)

```ts
/** The owner's facts for the given categories. Read-only, through the owner read scope. */
export async function showcaseFacts(scope: OwnerReadScope, categories: ReadonlySet<ShowcaseCategory>): Promise<ShowcaseDto>;
/** The acting account's own visibility, all three categories. */
export async function getMyVisibility(account: Account): Promise<VisibilitySettingsDto>;
/** Absolute write of one category on the acting account's own row. */
export async function setVisibility(account: Account, category: ShowcaseCategory, visibility: ProfileVisibilityValue): Promise<VisibilitySettingsDto>;
/** What friends see (the You preview): selfReadScope(account) + own settings + showcaseFacts. */
export async function getMyShowcase(account: Account): Promise<ShowcaseDto>;
```

`showcaseFacts` runs only the asked categories, in parallel, on `scope.db`, per §6.3 (bests: sessions in the window → `newBestSetsWith` → one `loggedExercise.findMany` for exercise ids and names → library filter → `pickRecentBests`; count; block). It builds its answer field by field (no row spread). It never writes, never imports `@/lib/db`, `getExerciseListCalls`, `requireCapability`, `computeEntitlement`, `resolveRequestEntitlement`, `checkPlan`, `gatherRows`, `describeScope` or `getExerciseProgression`, and never selects a weight, rep, gym, goal or session name into its answer.

### 8.4 `data/social-access.ts` (the only cross-account decision)

```ts
/**
 * Overload 2.0 C: what `username` shows the actor, or null when the actor may
 * not see that person at all (null exactly when resolvePerson is null, so a
 * caller answers not_found identically). `{}` for every relationship but
 * accepted friends, and for a friend who shows nothing.
 */
export async function friendShowcase(account: Account, username: string): Promise<ShowcaseDto | null>;
```

On every call:

1. `resolvePerson(account, username)` (with the §8.5 fix). Null → return null.
2. Relationship other than `friends` (`self`, `blocked`, `incoming`, `outgoing`, `none`) → return `{}`. No further query.
3. `grantRow(db, me, personId)`: one fixed SQL statement on `profiles`, `friendships` and `user_blocks` only: the owner is `status = active` with a username; the actor is `status = active`; an accepted `friendships` row joins them; no `user_blocks` row either way. It returns the three visibility columns and `time_zone`. No row → `{}`.
4. Categories = those whose value is `'friends'`. None → `{}`. No scope is built and no training table is queried (RD-C-52; tested).
5. `showcaseFacts(ownerReadScope(personId, timeZone), categories)`.
6. `grantRow` again (RD-C-59). If it no longer holds, or the categories no longer include one that was read, return `{}` and discard the facts.
7. Return the facts projected again through a key allowlist (`recentBests[].exerciseName`, `workoutCount`, `currentBlock.{week,weeks}`).

`social-access.ts`'s own SQL still names only `profiles`, `friendships`, `user_blocks` and `share_invitations`.

### 8.5 `resolvePerson`: the block and suspension fix (RD-C-22)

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

- A blocked account that blocks back, is suspended, or turns search off reads `blocked` with exactly the same keys and values as one that did nothing (bio `null` in every case).
- Unblock (`unblockByUsername`) works for a suspended account (unchanged).
- A deleted account's rows are gone with it: it leaves Blocked accounts and reads not found (RD-C-23).
- `listRelationships`' blocked list is unchanged; the two views now agree.

### 8.6 `api/mobile/visibility.ts` (new)

`readMyVisibility(account)`; `putVisibility(account, segment, request)` (body limit 256 bytes; an unknown segment → 404 `not_found`; a value other than `only_me`/`friends`, including `public`, → 400 `validation_error` with `details.visibility`); `readMyShowcase(account)`; `readFriendShowcase(account, username)` (null → the same `not_found` error `readProfile` throws, byte-identical body, for every username `readProfile` would refuse, malformed ones included).

### 8.7 `app/(app)/settings/privacy/actions.ts` (new action)

`setVisibilityAction(category: unknown, visibility: unknown)`: `requireAccount()` first, then validation of both arguments (anything else → the shipped `validation_error` result), then `setVisibility(account, …)`, then `revalidatePath("/settings/privacy")` and `revalidatePath("/you")`. The account is always the session's.

### 8.8 Unchanged and reused

`getProfile` and `ProfileDto`; `searchPeople`; `listRelationships`; `eligibleToSend`; `sendInvitation`; every friend, block and invitation write; `getProfileSummary`; `newBestSetsFor`'s answer; `updateMySocial` (it never reads or writes the new columns).

## 9. Mobile API (`/api/mobile/v1`)

### 9.1 New

| # | Endpoint | Answer | Notes |
|---|---|---|---|
| E1 | `GET /me/visibility` | 200 `VisibilitySettingsDto` | The `mobileRoute` pipeline: bearer verified with `getUser`, 401, 403 `account_suspended`, 426; the account comes only from the token |
| E2 | `PUT /me/visibility/{category}` | 200 `VisibilitySettingsDto` | `category` is `recent-bests`, `workout-count` or `current-block`; body `SetVisibilityRequestDto`. Absolute natural-key write: retry-safe without an `Idempotency-Key` |
| E3 | `GET /me/showcase` | 200 `ShowcaseDto` | Own preview; query parameters ignored |
| E4 | `GET /people/{username}/showcase` | 200 `ShowcaseDto`, or 404 `not_found` | 404 exactly when `GET /people/{username}` is 404, byte-identical. `{}` for every non-friend relationship |

All four join `tests/support/mobile-endpoints.ts` and the isolation registry. None resolves an entitlement.

### 9.2 Reused unchanged

`GET /people/{username}` (same keys; for an account the viewer blocked, `bio` is now always `null` and the answer is 200 `blocked` instead of 404 when it blocked back or was suspended), `GET|PATCH /me/social`, `GET /friends`, every relationship and invitation route.

### 9.3 Compatibility (RD-C-43, RD-C-57)

- Builds 1.0.0 (2) to (5) and dev build 0.1.0 (4) never call E1–E4. They keep working and never show a friend's showcase.
- `PATCH /me/social` ignores unknown keys and never touches the new columns, so a build that sends every field on save can't reset or expose a category.
- The only change an old build can observe: the RD-C-22 blocked answer, a shape every build already handles.
- **Old builds' words.** Builds 1.0.0 (3) to (5) bundle no line claiming that friends never see your training: the lines §7.1 rewrites are Overload 2.0 staging code only (verified with `git grep`, §7.1). The dev build on the staging channel carries them until C's OTA arrives. No Production build or OTA may carry B's or A5's words without C's rewrite (RD-C-57, runbook §3).
- No staging OTA of C is published to an older runtime (no fingerprint change, §12).

## 10. Web UI (`apps/web/src/`)

### 10.1 Routes

| Route | Change |
|---|---|
| `app/(app)/settings/privacy/page.tsx` | Adds `getMyVisibility` (caught separately: on failure the section renders its read-failed line, never controls) and renders `VisibilitySection` between the form's search block and its sharing block (design §6.1); intro from the new `privacyIntro` |
| `app/(app)/settings/privacy/actions.ts` (new) | `setVisibilityAction` (§8.7) |
| `app/(app)/people/[username]/page.tsx`, `read-person.ts` | When the relationship is `friends`, also calls `friendShowcase` (caught separately → the section's error line) and passes the `ShowcaseDto` to `PersonProfile`. `canSend` still stops at the server (RD-B-42) |
| `app/(app)/you/page.tsx` | Adds `getMyShowcase` (its own `<Suspense>` boundary and error line) and renders `WhatFriendsSee` |

### 10.2 Components

`components/social/visibility-section.tsx` (client island: one segmented radiogroup per category on the Layered `segmented-control`; optimistic; **a row is disabled while its own save is pending**, so its writes can't overtake each other (RD-C-54); `role="status"`), `components/profile/showcase-section.tsx` (server component; takes `ShowcaseDto` and a display name only), `components/profile/what-friends-see.tsx`, notes in `components/profile/notes.tsx` (`ShownBecauseNote` added; words from §7.1). `PersonProfile` accepts `ProfileDto | PersonDto` plus an optional `ShowcaseDto`, nothing else about the person.

### 10.3 Tests in place

`tests/unit/deliberate-absences.test.ts` and the protected-route test cover the new action; the gallery (`/dev/design-system`) gains `VisibilitySection`, `ShowcaseSection` (each category alone and together) and the notes, in both themes.

## 11. iPhone UI (`apps/mobile/src/`)

| Area | Change |
|---|---|
| `api/visibility.ts` (new) | `useMyVisibility()` (key `["visibility"]`); `useSetVisibility(category)` with TanStack `scope: { id: "visibility-" + category }` so one category's writes run in order (RD-C-54), optimistic update of `["visibility"]`, rollback on error, then invalidates `["visibility"]` and `["my-showcase"]`; `useMyShowcase()` (key `["my-showcase"]`, `staleTime: 0`); `useShowcase(username, { enabled })` (key `["showcase", username]`, `staleTime: 0`) |
| `api/social.ts` | `useInvalidateSocial` (every relationship write) also removes `["showcase"]` queries |
| `api/training.ts`, `api/library.ts` | `markDerivedStale` and the block writes add `["my-showcase"]` beside `["profile-summary"]` |
| `social/VisibilitySection.tsx` (new) | Design §6.1 in `MyProfileScreen`, outside the form's Save, as a `GroupedList` with header and footer; `ui/SegmentedControl`; announcement and haptics |
| `profile/ShowcaseSection.tsx`, `profile/WhatFriendsSee.tsx` (new) | Design §6.2, §6.3 |
| `social/PersonScreen.tsx` | `useShowcase(username, { enabled: relationship === "friends" })`; the section; the new privacy line; the blocked state shows no bio |
| `profile/ProfileScreen.tsx` | `WhatFriendsSee` above the owner note; pull to refresh refetches `["my-showcase"]` |
| `profile/Notes.tsx` | Words from §7.1; `ShownBecauseNote` |

## 12. Backward compatibility, OTA and build impact

- **API:** additive (§9.3).
- **iPhone:** JavaScript only; `eye` is a system SF Symbol; no native module, font, permission, `app.config.ts` or `tokens.ts` change, so no fingerprint change. Staging OTA on the current staging development build's runtime.
- **Web:** URLs unchanged; one new server action.
- **Database:** `9z` on `overload-dev` only, before PR 1's merge deploys staging web (§16).
- **Production:** nothing; the runbook holds the owner's later steps and gates.

## 13. Authorization and privacy

**Rules, each enforced on the server on every request:**

1. **Identity.** `requireAccount()` on the web; the bearer token on the API. A username only selects a target, through `resolvePerson`.
2. **Who may receive a showcase:** an active viewer and an active owner with a username, joined by an accepted friendship, with no block either way; checked in `social-access.ts` before and after the read (§8.4 steps 1–3, 6).
3. **What:** only the three categories, and only those the owner set to `friends`, only the §6.3 fields, projected twice.
4. **How it is read:** only through an `OwnerReadScope`: scoped to the owner, read-only at runtime and in types (§8.1).
5. **Not-found sameness:** `friendShowcase` is null exactly when `resolvePerson` is null; E4's 404 body equals `GET /people/{username}`'s. An account the viewer blocked always reads `blocked`.
6. **No settings leak by answer:** no endpoint returns another account's visibility values; off and empty give the same answer.
7. **No Pro leak:** no plan is resolved for either side; no Pro reader is reachable.
8. **Personal data:** no first or last name, email, gym, date, weight or id in a `ShowcaseDto`; logs name no account, username or value.
9. **Storage:** nothing derived is stored.

**Threat model (for the security reviews).**

| Threat | Defence | Test |
|---|---|---|
| A non-friend reads a category | §8.4 steps 2–3 | §14.1 matrix |
| A friend reads a category the owner left Only me, or a block's name | §8.4 step 4; no name field exists in the DTO or the projection | §14.1, §14.2, §14.4 |
| A friend reads more than the category's fields | Library-only names, field-by-field build, allowlist projection, DTO type | §14.2 mode 3, §14.4 |
| A third account's data leaks through the owner's read | The owner read scope ANDs the owner's id | §14.1 "third account" |
| A defect writes through the owner's handle | `OwnerReadScope` refuses writes, raw SQL and transactions at runtime; it is not an `Account` | §14.4 runtime-refusal test |
| A friendship ends during a read | Grant re-checked after the read (RD-C-59) | §14.1 lifecycle (interleaved) |
| Suspended owner or viewer | Status checks; pipeline 403 | §14.1 |
| Probing existence through E4 | Null ⇔ `resolvePerson` null; identical 404, malformed usernames included | §14.1, §14.2 |
| Detecting a block-back or suspension | §8.5 | §14.3 |
| **Timing: today's activity** | Every answer counts only workouts finished before the owner's today (`completedAt`, else `performedOn`), whatever their planned date, and best-set comparisons use the same population (RD-C-51). **Residual, accepted (RD-C-39):** a friend who looks daily learns on which day the count rose (the day after a workout was finished); and an edit made today to a workout finished earlier (`editLoggedSet`, Edit workout) changes the bests at once, because an edit leaves `completedAt` unchanged. **Also accepted, as a Production gate item (RD-C-39, security review 2 S2):** a friend who looks daily learns which lift got a new best and on which day (it appears the day after the workout, and drops off about 31 days later unless newer bests push it out first); and the block's activation, start or archive shows the same day, and the weekly rollover reveals the weekday the block started. The bests are returned in name order, so their order says nothing more (RD-C-121) | §14.1 (a workout finished today, and a missed day logged late and finished today, are not shown until the next day; frozen clock) |
| **Timing: off versus on-but-empty** | **Accepted (RD-C-52):** the off path runs no training query, so it may answer faster; a friend could learn a category is on but empty. The on path's time also grows with the owner's history, so it hints at how much they have logged. Friends only; low value | §14.1 query-logging test pins that denied and all-off paths query nothing else |
| An old build re-exposing or resetting a setting | Separate endpoint; `PATCH /me/social` ignores unknown keys | §14.5 |
| Out-of-order writes of one category | iPhone mutation scope; web row disabled while pending | §14.5, §15 |
| Pro value to a Free account | No entitlement read; no Pro reader reachable | §14.4, §14.1 |
| Account id from input | None accepted | §14.4, §14.5 |
| A future field added without review | Key-set pin | §14.4 |

## 14. Isolation and privacy tests (adversarial)

All in `apps/web/tests/integration/isolation/` unless noted; they run with `npm test`'s integration project on the local test database.

### 14.1 The visibility matrix (`friend-showcase.int.test.ts`, new)

**World:** owner A with finished workouts inside the window, before it, and today, plus a missed day logged late and finished today; new bests on two library lifts, on one custom lift ("Canary Press") and on a machine at a gym; an active started block, a draft and an archived one; completed goals; cardio. Viewers: B (accepted friend), C (incoming request to A), D (A requested D), E (stranger), F (A blocked F), G (G blocked A), H (A and H blocked each other), S (A's friend, suspended), X (a friend of B only). A third account Z with its own data and a friendship with A. An owner N with no username, befriended before the username was cleared (N6).

**For each of the eight combinations of A's three settings,** with **A discoverable and A private** (N6), as each viewer, through E4 and `friendShowcase`:

- B gets exactly the categories set to `friends` that have content, with §6.3's values; nothing else; identical in both discoverability states.
- C, D, E (A discoverable) and X get `{}` with 200 or 404 identical to a missing username, exactly as `GET /people/{A}` answers them.
- E with A private, F (whom A blocked), a missing username → not found. S as viewer → 403 (pipeline), and `friendShowcase(S, A)` is null.
- G (who blocked A) and H (A and H blocked each other) read A as blocked: 200 `{}` (RD-C-22, RD-C-68). F's view of A, and A's view of G: not found. A's view of F and H: `{}` (blocked), 200.
- A's own E4: `{}` (self); A's E3 equals what B receives.
- A suspended: B gets 404, identical to missing. N: every viewer gets not found.
- **Malformed usernames** (N6): for `@A`, `A` in another case, a name with invalid characters, an empty and an over-long one, E4's status and body equal `GET /people/{x}`'s byte for byte.

**Timing and windows (RD-C-51):** with a frozen clock in A's time zone, a workout finished today is in neither the count nor the bests until the owner's next day; **a missed day logged late and finished today** (its `scheduledFor` days earlier, inside the window) is in neither until the next day, and does not remove an earlier best it would beat or tie; a session with `completedAt` null and `performedOn` before today counts, one with `performedOn` today does not; a best exactly 30 days before today is in, 31 days is out; the window crosses midnight in A's zone, not the server's.

**Lifecycle:** unfriend → `{}`; block → 404 (for the blocked) or `{}` (for the blocker); a category turned off → gone; the block archived → gone; a custom lift's best → never; the fifth-newest library best → never. **Interleaved (RD-C-59):** the friendship is removed between the facts read and the second grant check (a hook in the test) → `{}`.

**Nothing read when denied (RD-C-52):** with Prisma query logging on, every path that answers null or `{}` before step 5 (each non-friend relationship, all categories off, a failed grant) issues no query naming `logged_sessions`, `logged_exercises`, `logged_sets`, `mesocycles` or `exercises`, and never calls `ownerReadScope` or `createAccountClient` (spied).

**Free/Pro sameness:** B's answer and A's E3 are byte-identical with A or B on Free, on Pro, and with the entitlement read made to fail.

**Third account:** Z's rows never change or appear in A's showcase.

### 14.2 The canary sweep, third mode (`friend-canary.int.test.ts`)

B's sweep runs a third time with **A showing all three categories to friends**. The world gains an active block named "Canary Block" and a library-lift new best inside the window.

- For C to G (and H, S, X added), every assertion of B's sweep holds unchanged, through every `GET` route (now including E1–E4) and the web reads (now including `friendShowcase`, `getMyShowcase`).
- For B: A's workout count appears only in B's E4 answer and `friendShowcase(B, A)`, at `workoutCount`, and the block's week only at `currentBlock`; "Canary Block" (the block's name) appears **nowhere** (RD-C-65). "Canary Press", "Canary Gym", "Canary Session", "Canary Rowing", 7731.25, 13, 587 and every A id never appear in any of B's answers.
- Positive control: as A, E3 contains each of the three values, and still no block name.
- With A showing nothing, every E4 answer is `{}` or the not-found body, and B's sweep matches its shipped expectations.

### 14.3 Block and suspension fix (`social.int.test.ts`, extended)

- A blocked F; F then blocks A: `GET /people/F` as A → 200 `{ username, displayName, relationship: "blocked", bio: null, canSend: false }`, equal to the answer before F blocked back.
- The same after F is suspended, after F is reactivated, and after F turns search off; F's bio is never in the answer.
- F stays in A's `GET /friends` `blocked` list; `DELETE /blocks/F` succeeds; after unblock, F (blocked A, or hidden and unrelated) → 404 identical to missing.
- A deleted account A had blocked: gone from the list, 404.
- `sendInvitation` to F keeps the shipped "Unblock @f to send them workouts." refusal.
- B's pinned cases that this fix changes by design are updated with a comment citing RD-C-22 (B RD-B-50 allowed `resolvePerson` to change only through a privacy review; this is that review).

### 14.4 Guards (`apps/web/tests/unit/social-privacy-guards.test.ts`, extended)

- `social-access.ts`'s SQL still names only the four social tables (unchanged guard).
- `ownerReadScope` is imported only by `social-access.ts`, and called only in `friendShowcase`; `selfReadScope` only by `lib/profile/showcase.ts`. No new `createAccountClient` call anywhere (the allowlist: `account.ts`, `account-db.ts`, `operator.ts`, `email-verification.ts`, `owner-read-scope.ts`).
- **Runtime refusal (S3):** an `OwnerReadScope`'s client throws on `create`, `update`, `upsert`, `delete`, `deleteMany`, `updateMany`, `createMany`, on every other model, and on `$queryRaw`, `$queryRawUnsafe`, `$executeRaw`, `$executeRawUnsafe`, `$transaction`, `$extends`; it allows the four reads on the four models.
- `showcaseFacts` is imported only by `social-access.ts` and `lib/profile/showcase.ts`. Its parameter type is `OwnerReadScope`, and no function taking an `Account` is called with a scope (a type-level test).
- **Read-only reach:** `lib/profile/showcase.ts` (outside `setVisibility`'s one `profile.update`), `owner-read-scope.ts`, and `newBestSetsWith` with every function it calls contain no write, no `$executeRaw`, no `$transaction`, no `@/lib/db`, and none of `getExerciseListCalls`, `requireCapability`, `computeEntitlement`, `resolveRequestEntitlement`, `checkPlan`, `gatherRows`, `describeScope`, `getExerciseProgression`.
- **B's "`lib/profile/**` stays owner-only" guard is updated (N7):** `lib/profile/showcase.ts` is the one file whose reads may run on another account's rows, and only through an `OwnerReadScope` it receives; it still never imports `@/lib/db`, `social-access.ts` or `workout-share-access`. The other `lib/profile/**` files keep B's rule unchanged.
- The serialized key sets: `ShowcaseDto` ⊆ {`recentBests`, `workoutCount`, `currentBlock`}; `recentBests[]` = {`exerciseName`}; `currentBlock` = {`week`, `weeks`} exactly (no `name`, RD-C-65). `ProfileDto`, `PersonDto`, `InvitationSummaryDto`, `MySocialDto`, `NewBestSetDto` equal the shipped sets.
- No file under `app/(app)/people/**`, `components/social/**`, `components/profile/**` or `apps/mobile/src/{social,profile}/**` reads `canSend` or any person field outside `ProfileDto | PersonDto | ShowcaseDto`.
- `setVisibilityAction` calls `requireAccount()` before using an argument.

### 14.5 Writes and compatibility (`visibility.int.test.ts`, new)

- E2 sets only the acting account's column; another account's never moves; a username, id or `userId` in the body is ignored.
- Repeat PUT: same state. `privacy_chosen_at` never changes on a visibility write (RD-C-60).
- `public`, `""`, a number, an array → 400; an unknown segment → 404.
- **Ordering (RD-C-54):** two PUTs for one category sent in sequence through the iPhone hook's mutation scope land in order (mobile test); on the web the row is disabled until its save settles (component test).
- `PATCH /me/social` with every field a 1.0.0 (2) build sends, plus stray visibility keys: the columns stay as they were.
- Migration: every profile has `only_me` in all three columns; `privacy_chosen_at` unchanged by `9z`. The out-of-order check of §6.1 (RD-C-62).
- Export contains the three columns under `profile`; deletion leaves no row.
- RLS: `profiles` still enabled with no policies; the anon Data API returns nothing for it.

### 14.6 Mobile API registry (`mobile-api.int.test.ts`)

E1–E4: `accountEndpointMatrix` (401, 403 suspended, 426, a deleted account's token) and isolation blocks.

### 14.7 Existing suites kept green

`social.int.test.ts`, `sharing.int.test.ts`, `profile-summary.int.test.ts`, `send-to-person.int.test.ts`, `exercise-history.int.test.ts` (including every `newBestSetsFor` case after the §8.2 refactor), `account-deletion.int.test.ts`, `export.int.test.ts`, `profile.int.test.ts`.

### 14.8 Coverage registry

No new owned model. `coverage.ts`'s header gains: "Overload 2.0 C (Granular Social Privacy): no new owned model; Profile gains three visibility columns (9z). friend-showcase.int.test.ts proves only an accepted, unblocked, active friend receives a category, only when its owner chose Friends, only the allowed fields, read through a read-only owner scope, with the grant re-checked after the read; friend-canary.int.test.ts runs a third mode with every category shown; visibility.int.test.ts proves the settings are the acting account's own; mobile-api.int.test.ts covers the four endpoints."

## 15. Testing (beyond §14)

**Shared unit:** `showcase.test.ts` (`pickRecentBests` order, ties, cap 4, dedupe by latest date; `bestsWindow` edges; `blockWeek` before start, week 1, mid, clamp; `categoryFromPath` round trip and rejection of unknown segments; `isShowcaseEmpty`); `visibility-copy.test.ts` (words pinned to design §6; every string passes `assertIphoneWords`); `owner-read-scope.test.ts` (runtime refusals; UTC fallback for an invalid zone); the enum parity test; the icon-map test.

**Server integration** (`showcase.int.test.ts`): §6.3 definitions one by one (window edges in the owner's zone, a deload-week workout, a first performance, a machine best at one gym, Wing-It counted, cardio not, today excluded); computed on read (edit a set so a best is no longer new → gone; archive the block → gone).

**Web:** `VisibilitySection` (radiogroup keys, optimistic change, row disabled while pending, rollback and banner, read-failed state shows no control), `ShowcaseSection` (each category alone, all, none), `PersonProfile` (section only for friends; the shown-because note replaces the privacy line; blocked without bio), `WhatFriendsSee` (shown, nothing, error).

**iPhone:** `visibility.test.tsx` (segments, optimistic save, rollback, announcement, ordered writes under the mutation scope), `showcase.test.tsx` (section requested only for friends; error line; blocked without bio), invalidation pins, the purchase-word scan.

**Not run by an unattended run:** device checks (VoiceOver, Dynamic Type, haptics). Reported as unverified.

## 16. Slicing and gates (reviewable PRs into `staging`)

**Gate 0 — the owner's answers: answered 2026-12-14** (README OD-16; RD-C-64). All three categories are approved, the current block as its week only; §7.4 is amended in the program folder. PR 1 may start.

| PR | Content | Tests | Clients | Gate |
|---|---|---|---|---|
| 1. Mechanism, the three categories, migration, server, API, block fix, `CLAUDE.md` and skill amendments | §6, §7, §8, §9, the `resolvePerson` fix; then §20 and §21 as its last commit | §14 (all), §15 shared unit and server integration | API | **Security review 1**; then the §20/§21 commit; then `9z` applied to `overload-dev` (after the RD-C-62 check); then merge |
| 2. Web | §10, copy on web surfaces | Web component tests, gallery baselines | Web | Independent review; `overload-visual-review` |
| 3. iPhone | §11 | iPhone tests, words scan | iPhone | Independent review; staging OTA |
| 4. Guidance and closeout | Help (design §17), tour words, release notes, the privacy-policy wording (staging, owner approval pending), coverage header | Help, tour, release-note and privacy-policy tests | Both | **Security review 2** before merge |

**Order:** PR 1 (Gate 0 is answered); PRs 2 and 3 are independent; PR 4 last.

**PR 1 and stop condition 1.** The implementing run follows RD-C-35 and README RD-9: the cross-account read this spec plans (`friendShowcase` → `showcaseFacts` through an `OwnerReadScope`) is the sanctioned exception this spec writes into `CLAUDE.md` (§20), not a breach of stop condition 1, provided it is built exactly as §8 says. Until PR 1's §20 commit lands, the run treats this spec's §20 text as the governing rule for that one path. Anything beyond it (another reader, a write, a field outside §7.3) is still a stop.

**Security review 1** (a separate reviewer given the code, not this spec's conclusions, plus this checklist): every row of §13's threat model has a defence in code and a passing test; `friendShowcase` → `showcaseFacts` is the only path to another account's facts; the owner scope is read-only at runtime and in types; the grant is re-checked; not-found sameness by byte comparison, malformed usernames included; the `resolvePerson` change; only the three approved categories exist and no block name is read into an answer; the migration is additive with `only_me` defaults; RLS unchanged; no Pro reach; no id from input; logs carry no personal data. Findings are fixed in PR 1; only then does PR 1 add the §20/§21 commit, and only then is `9z` applied.

**Security review 2:** the same checklist against the merged phase on staging; it **re-confirms the §20 and §21 text** against the code, plus: no UI reads a field outside the DTOs; no screen reveals another person's settings; copy says only what is true. **If review 2's fixes touch PR 1's code, review 2 is re-run** on the result (RD-C-63).

Each PR runs lint, typecheck, format, unit, the integration suite where it touches the server, and the build. No run applies a migration to Production.

## 17. Visual acceptance references

From `docs/pitches/overload-2-0/o2-00-design-governance/assets/reference/`, plus `preview.tsx` here:

- binding: `p3s-friend-*`, `p3s-settings-*`, `p3s-states-*` frames 1–7;
- layout only (content per design §14): `p3s-friendOptIn-*`, `p3s-states-*` frame 8.

The preview draws the three approved categories, the current block as its week only (OD-16). **Baselines:** the A1 gallery baselines regenerate in PR 2; PR 4's new Help article changes the eight `help-home-*` and eight gallery baselines again (as B RD-B-140). Signed-in pages are reviewed on `overload-dev` with two befriended dev test accounts at 390, 820 and 1440 px in both themes. iPhone screenshots come from the simulator where possible; otherwise unverified.

## 18. Acceptance criteria

1. **Owner decisions.** Exactly the three OD-16 categories exist in code, schema and DTOs; no block name field exists.
2. **Default.** Every account starts with all three categories Only me.
3. **Settings.** Profile & privacy shows one row per category with Only me | Friends controls that save at once, never overtake each other, roll back on failure, and never render in a guessed state.
4. **Friends only.** Only an accepted, unblocked, active friend receives a category; every other relationship gets `{}` or the identical not-found answer (§14.1).
5. **Fields.** A friend receives only §6.3's values, counting only workouts finished before the owner's today, whatever their planned date (§14.1, §14.2, §14.4).
6. **Read-only owner scope.** Every training read for another account goes through an `OwnerReadScope` that refuses writes at runtime; the grant is checked before and after.
7. **Friend profile.** Shown by {name} appears above Between you only when something is shown; rows open nothing.
8. **You preview.** What friends see equals the friend's view.
9. **Block fix.** An account you blocked always reads as blocked, without bio (§14.3).
10. **No Pro leak.** Answers are identical across Free, Pro and a failed plan check.
11. **Compatibility.** Old builds work; shipped DTOs keep their keys.
12. **Computed on read.** No stored showcase.
13. **Copy.** Every line in §7.1's table is updated; none claims something untrue.
14. **Migration.** `9z` is additive, applied to `overload-dev` only, after the out-of-order check.
15. **Reviews and amendments.** Review 1 passes before the §20/§21 commit and `9z`; review 2 re-confirms (and is re-run if its fixes touch PR 1's code).
16. **Visual.** Every screen passes `overload-visual-review` in light and dark.

## 19. Explicit non-goals

Everything in pitch §4; the block's name; any field in `ShowcaseDto` beyond §7.3; any change to `ProfileDto`; a Public value; a per-friend audience; a stored or cached showcase; a feed or notification of a friend's activity; a change to search, friend, invitation or sharing rules other than §8.5.

## 20. The `CLAUDE.md` amendment (README RD-9; applied as PR 1's last commit, after security review 1; re-confirmed by review 2)

Six replacements, verbatim. The category list in (d) is exactly the three categories of README OD-16. Nothing else in `CLAUDE.md` changes.

**(a) Opening paragraph.** Replace

> Every lifter has their own account, and no account can see, change, or learn anything about another account's data.

with

> Every lifter has their own account, and no account can see, change, or learn anything about another account's data beyond its profile fields, what it shares, and the Overload 2.0 C showcase (the categories listed under Product boundaries, shown only to accepted friends, for each category its owner set to Friends).

**(b) First invariant, "Scoped access only".** Replace

> Lib functions take the acting `Account` (from `requireAccount()` in `src/lib/data/account.ts`), never a bare `userId`.

with

> Lib functions take the acting `Account` (from `requireAccount()` in `src/lib/data/account.ts`), never a bare `userId`. One narrow exception reads another account's rows: the Overload 2.0 C showcase. `friendShowcase` in `src/lib/data/social-access.ts` decides the grant (accepted friends, both active, both with a username, no block either way, the category set to Friends) before and after the read, and the only read is `showcaseFacts` (`src/lib/profile/showcase.ts`) through an `OwnerReadScope` (`src/lib/data/owner-read-scope.ts`): a client scoped to the owner that refuses every write, raw query and transaction, and any relation outside the five training models it reads. No other code reads another account's training rows, apart from the admin aggregate counts and the operator and QA tasks named elsewhere; the Pitch 27 and 27B readers (`workout-share-access.ts`, `social-access.ts`) read only share snapshots, profile fields and relationship rows; nothing writes another account's rows.

**(c) Product boundaries, "No social network", first sentence.** Replace

> **No social network.** No feed, following, comments, messaging, or leaderboards, and no account ever reads another account's data live.

with

> **No social network.** No feed, following, comments, messaging, or leaderboards, and no account reads another account's data live except a friend's showcase through `friendShowcase` → `showcaseFacts` (below).

**(d) The same paragraph.** Replace

> Friendship never grants access to anything; there is no feed, following, messaging, or view of anyone's training.

with

> Friendship grants nothing by itself; there is no feed, following, messaging, or view of anyone's training beyond the showcase. Overload 2.0 C (Granular Social Privacy, migration 9z) lets a lifter show accepted friends, and only them, these things, each its own choice and Only me by default: the names of library lifts with a new best set in the 30 days before today (never weights, reps or dates); the number of workouts finished before today; and the active block's week, as "Week N of M" (never its name). They are computed on every read and never stored. Nothing else is shown: no weights, reps, e1RM, dates, gyms, goals, block names, sessions, exercise lists, custom exercise names or Pro values, and never to requesters, strangers, blocked or blocking accounts. There is no Public visibility. `friendShowcase` (`src/lib/data/social-access.ts`) is the only code that decides it; `showcaseFacts` through an `OwnerReadScope` is the only code that reads it. An account the viewer blocked always reads as blocked, whatever it has done since.

**(e) Stop condition 1.** Replace

> Any read or write of owned data that is not scoped to the acting account, an account id taken from client input, or anything that lets one account see or detect another's data.

with

> Any read or write of owned data that is not scoped to the acting account, an account id taken from client input, or anything that lets one account see or detect another's data, except the sanctioned reads the first invariant and Product boundaries name: the Pitch 27 share snapshot (`workout-share-access.ts`), the Pitch 27B profile fields and relationship rows (`social-access.ts`), and the Overload 2.0 C showcase (`friendShowcase` → `showcaseFacts` through an `OwnerReadScope`, the listed categories only). A new showcase category or field, any other path to another account's rows, or any write through any of these paths is still a stop.

**(f) Testing priority 1.** After

> …and that deleting an account removes only that account's rows.

add

> For the Overload 2.0 C showcase, prove the opposite as narrowly: only an accepted, unblocked, active friend receives a category, only when its owner chose Friends, only the allowed fields, through the read-only owner scope with the grant re-checked after the read; every other relationship gets an empty answer or the identical not-found; and a path that denies reads no training table.

## 21. The `overload-design-system` amendment (applied with §20 in PR 1)

In "Social surfaces and privacy design" (the three categories of README OD-16):

- Rule 1, second bullet: "It never shows workouts, records, plans, gyms, goals, counts or dates" gains ", except the showcase categories its owner chose: library lift names with a new best set in the 30 days before today, the count of workouts finished before today, and the active block's week (never its name)".
- Rule 1, third bullet: replace "Until Phase C's privacy spec and security review amend this rule, nothing more is shown. Even then (architecture §7.4), …" with "Phase C (O2-C) adds only those categories, each opt-in and Only me by default, to accepted friends only. Nothing else, ever, without a new privacy spec and security review."
- Rule 3: replace "Only me / Friends / Public; the default is Only me." with "Only me / Friends; the default is Only me. Public is not built (O2-C RD-C-11)."
- Rule 4 gains: "An account you blocked always reads as blocked, whatever it has done since (O2-C RD-C-22)."

## Resolved Decisions

| # | Decision | Rationale and authority |
|---|---|---|
| RD-C-1 | **Categories:** New best sets (`recent_bests`), Workout count (`workout_count`), Current block week (`current_block`), each its own choice; all three approved by the owner (OD-16, RD-C-64). | Brief §7 read through §7.4; architecture §7.3 Tier 3 names best sets, workout count and current block name as candidates. |
| RD-C-2 | **New best sets never show numbers** (owner OD-C-1: names only, 2026-12-14). "315 × 5" stays forbidden by §7.4's "never per-set weights". | Architecture §7.4 (approved, binding); brief "Do not implement public sharing of detailed training data merely because a UI preview depicts it". |
| RD-C-3 | **No list of completed workouts.** Session names are plan content and dates reveal a schedule. | §7.4; design-system social rule 1. |
| RD-C-4 | **No block archives or past blocks.** | §7.4 ("never … plans"). |
| RD-C-5 | **No goals reached count, goals or achievements.** | §7.4 ("never … goals"). |
| RD-C-6 | **No friends-related information** (friend count, lists, mutual friends): third parties chose nothing; a count invites comparison. | First invariant; §7.3 lists the friend count as its own decision. |
| RD-C-7 | **New best sets content:** up to four **library** lift names with a new best set in the 30 days before today in the owner's zone: the four newest, returned in name order (RD-C-121); no weight, reps, e1RM, date or gym; custom exercises excluded (free text can name a gym or a person); detection is the shipped Free records rule. | §7.4; architecture §9 (new best set is Free); A4 (one formula); design-system rule 5. |
| RD-C-8 | **Current block content:** the active, started block's week ("Week N of M", B's clamp) only. Never its name, sessions, split, schedule, deloads or dates (owner OD-C-3 b). | §7.3 Tier 3; §7.4 as amended by OD-16; security review B3. |
| RD-C-9 | **Workout count** (owner OD-C-2): workouts finished before today, all time; no rolling window (a window shows when someone stopped). | B RD-B-4 definition; least exposure; RD-C-51. |
| RD-C-10 | **Omission rule:** a category is in the answer only when shown and non-empty, so off and empty give the **same answer**. Their timing may differ (RD-C-52). | Design principle 5; social rule 3. |
| RD-C-11 | **No Public.** The enum has `only_me` and `friends`. The shipped search switch remains the only "anyone" lever, for the shipped profile fields. | §7.4; §7.3 ("public profiles: not recommended"); CLAUDE.md product boundaries; README RD-9. |
| RD-C-12 | **One audience, Friends.** No per-friend lists. | Smallest safe set. |
| RD-C-13 | **Enum columns on `profiles`, not a new table**: RLS, scope, export and deletion already cover it. | CLAUDE.md; 27B/27C pattern. |
| RD-C-14 | **Migration `9z_profile_visibility`**, after `9x` (A3b) and the reserved `9y` (A4c); independent of `9y`. | `prisma/migrations`; A4c spec RD-U15. |
| RD-C-15 | **No backfill.** Every existing and new row starts at `only_me`. (Its earlier clause on `privacy_chosen_at` is replaced by RD-C-60.) | Brief "Opt-in visibility is off by default". |
| RD-C-16 | **Export and deletion need no new code**; tests pin both. | `export.ts`, `deletion.ts`. |
| RD-C-17 | **Authorization lives in `social-access.ts` (`friendShowcase`)**; its own SQL stays limited to the four social tables; training reads go through `showcaseFacts` on an `OwnerReadScope` (RD-C-53). | CLAUDE.md (27B: the only cross-account reader); first invariant. |
| RD-C-18 | **No plan is resolved for viewer or owner**; every showcase value is Free on the owner's own profile; answers are identical on every plan and on a failed plan check. | CLAUDE.md (no Pro result to Free); architecture §9; B RD-B-43. |
| RD-C-19 | **`GET /people/{username}/showcase` is separate**; `ProfileDto` stays B's; its 404 is the profile's. | B RD-B-2; mobile rules. |
| RD-C-20 | **Settings are `GET /me/visibility` and `PUT /me/visibility/{category}`**, not on `/me/social`, which builds 1.0.0 (2) and (3) echo whole on save. | `profiles.ts` (review NB4); mobile rules. |
| RD-C-21 | **`GET /me/showcase` serves the You preview** through the same `showcaseFacts`. | Design principle 4. |
| RD-C-22 | **The block and suspension fix:** the viewer's own block is answered first, as `blocked` with username, display name and `bio: null`, whatever the other account did. | B RD-B-95; first invariant; §7.4 not-found sameness. |
| RD-C-23 | **A deleted account** leaves Blocked accounts and reads not found: its rows are deleted with it, and a freed username is already observable at signup. | CLAUDE.md deletion. |
| RD-C-24 | **Non-friends get `{}`, not 404,** when they can open the profile. | §7.4 not-found sameness. |
| RD-C-25 | **Each row saves at once, no confirmation,** outside the form's Save; optimistic with rollback; a read failure shows no control. | Design §6.1; A6 fail closed. |
| RD-C-26 | **Only me \| Friends segmented controls,** never accent-filled; the Settings row subtitle stays the shipped `privacyLine`. | OD-9; design-system "blue is for action"; `p3s-settings-*`. |
| RD-C-27 | **Shown by {name} sits above Between you**; the shown-because note replaces the privacy line when something is shown; rows open nothing. | `p3s-friendOptIn-*` layout; §7.4. |
| RD-C-28 | **What friends see on You,** after the tabs, before the owner note (desktop side column). | Task brief; design principle 4. |
| RD-C-29 | **Board deviations** as design §14. | §7.4; OD-9; OD-15; B RD-B-21. |
| RD-C-30 | **Copy rewritten** as §7.1, in the PR that ships each surface. | `overload-help-content`. |
| RD-C-31 | **Help:** new article `show-to-friends`; updates to five articles (design §17), naming the three categories and that a block's name is never shown. | `overload-help-content`. |
| RD-C-32 | **Tour:** no new step; the `friends` step body changes. | `overload-onboarding`. |
| RD-C-33 | **Release note** "Choose what friends see", not significant; B's provisional entry reworded; both re-dated at Production. | Design §17; B RD-B-137. |
| RD-C-34 | **Privacy policy** (wording amended by security review 2): "No other Overload account can see your data, except your username, display name and bio, to people who can open your profile; the workouts and blocks you choose to send; and anything you turn on under Shown to friends, which only your friends see." On staging in PR 4 (RD-C-122); owner approval before Production (RD-C-57). *Was:* "…except what you choose to show: your username, display name and bio, the workouts you send, and anything you turn on under Shown to friends…" | The policy must stay accurate; legal wording is the owner's. |
| RD-C-35 | **The `CLAUDE.md` and design-system amendments land as PR 1's last commit**, after security review 1 and before `9z` is applied, listing the three OD-16 categories; review 2 re-confirms them. (Replaces "PR 4, after review 2": the code that needs the exception arrives in PR 1, so the rule must change with it.) | README RD-9; security review B2. |
| RD-C-36 | **Gate 0 (answered 2026-12-14), four PRs, two security reviews** as §16. | Task brief; security review B1; B §16. |
| RD-C-37 | **The check-then-read window is closed by a second check** (RD-C-59). A grant that ends and is restored entirely between the two checks is the only residue; it can only expose data the viewer was entitled to at both checks. | Proportionate; security review N2. |
| RD-C-38 | **iPhone caching:** `["showcase", username]` and `["my-showcase"]` with `staleTime: 0`; relationship writes clear `["showcase"]`; training and block writes mark `["my-showcase"]`. | B RD-B-52. |
| RD-C-39 | **No new throttle; timing residue accepted.** E4 is friend-only and bounded, and the pipeline's 120-a-minute limit applies. Answers count only workouts finished before the owner's today (RD-C-51), so a workout finished today, including a missed day logged late, is never visible the same day. Accepted residue: a friend who checks daily learns on which day the count rose (the day after a workout was finished), and an edit made today to a workout finished earlier changes the bests at once (edits don't move `completedAt`). **Security review 2 (S2) adds two more residual channels, which the owner accepts knowingly as a Production gate item:** (a) which lift got a new best, and on which day: it appears the day after the workout, and drops off about 31 days later unless newer bests push it out first; (b) the block: its activation, start or archive shows the same day, and the weekly rollover reveals the weekday it started. The answer's order no longer adds to (a): the four lifts are returned in name order (RD-C-121). (v0.2 filtered only on `scheduledFor` and wrongly said today's training was never visible.) | Security review S1; re-review; proportionate. |
| RD-C-40 | **No admin view** of visibility or showcases. | CLAUDE.md admin boundary. |
| RD-C-41 | **Stop-condition check, corrected:** C **narrows two invariants by design**. The first invariant's scoped-access rule and stop condition 1 gain one sanctioned exception (the showcase read, §20(b), (e)), which README RD-9 requires to be written into this spec and applied only after review. No other invariant (logged history, baselines, RLS, signup, admin, Pro, secrets) is touched. Three brief items conflicted with §7.4; the owner resolved them and amended §7.4 (OD-16, RD-C-64). | CLAUDE.md stop conditions 1–2; README RD-9; security review B1, B2. |
| RD-C-42 | **OTA-safe:** JavaScript only on iPhone; `eye` added to the icon map. | Design-system native-build rules. |
| RD-C-43 | **Old builds** never call the new endpoints; the only observable API change is RD-C-22's, a shape every build handles. Their bundled words are a Production gate (RD-C-57). | Mobile rules. |
| RD-C-44 | **A viewer must be active**; a suspended owner reads not found. | Shipped suspension rules; §7.4. |
| RD-C-45 | **Names are shown as typed**; never a first or last name. | B RD-B-21; §7.4. |
| RD-C-46 | **Resolved by RD-C-64.** *Was:* **Each category beyond the baseline is an owner gate.** OD-C-1 (bests with numbers), OD-C-2 (workout count) and OD-C-3 (current block: none, week, or week and name) are answered in writing, by amending §7.4 or by accepting this spec's reading. A category is built and exposed only once approved. **Lift names for new best sets are the baseline**: §7.4 does not forbid them (§3). | Security review B1; architecture §7.4 (binding); CLAUDE.md stop condition 2. |
| RD-C-47 | **Resolved by the owner (OD-16, RD-C-64).** *Was:* **Three §7.4 conflicts are recorded, not resolved by the run:** (1) weights on bests vs "never per-set weights"; (2) the workout count vs "Counts on your own profile are yours alone" and §7.1's "counts … never"; (3) the current block vs "never … plans". v0.1's design §2 narrowed "plans" to "a plan's insides" without saying so; that narrowing is withdrawn. §7.1's table describes the state before C, and lift names meet no §7.4 prohibition, so the baseline is not a conflict. | Security review B1; §7.1, §7.4. |
| RD-C-48 | **Gate 0 answered (RD-C-64); PR 1 may start.** *Was:* **PR 1 waits for Gate 0** and builds the mechanism plus approved categories only; the migration adds columns only for built categories; an unapproved category has no column, key, copy or code. | Security review B1. |
| RD-C-49 | **The `CLAUDE.md` amendment is extended** to the first invariant's scoped-access bullet, stop condition 1 and testing priority 1 (§20(b), (e), (f)), each naming `friendShowcase` → `showcaseFacts` as the single path; (a) and (c) say "the Overload 2.0 C showcase (the categories listed)". | Security review B2, S5. |
| RD-C-50 | **The block shows its week only** ("Week 3 of 6"). The name is free text that can name a gym or a person, and activating a new block would publish its name with no fresh consent. The owner chose OD-C-3 (b), so option (c) is withdrawn (RD-C-65). | Security review B3; design-system rule 5. |
| RD-C-51 | **Nothing finished today is shown:** every answer counts only sessions finished before the owner's `startOfToday` (`completedAt`, falling back to `performedOn` when null), because `scheduledFor` is the planned date and a missed day logged late keeps an earlier one. The workout count also requires `scheduledFor < today`; recent bests keep the `scheduledFor` window `[today − 30, today − 1]`, and their comparison population uses the same cutoff. | Security review S1; re-review (should-fix 1). |
| RD-C-52 | **Off versus on-but-empty timing is accepted:** the off path runs no training query and may answer faster. Friends only, and they learn only that a category is on and empty. A test pins that denied and all-off paths query no training table and build no scope. **Also accepted (security review 2 nit):** the on path's time grows with the owner's history (the bests read and its comparison population), so a friend could roughly gauge how much the owner has logged. Friends only, and the same order of value. | Security review S2; security review 2. |
| RD-C-53 | **`OwnerReadScope`:** a distinct type (not `Account`) whose client is scoped to the owner and refuses, at runtime, every non-read operation, every other model, raw queries and transactions. Built by `ownerReadScope` (social-access only) and `selfReadScope` (the own preview only), with the time zone validated. `newBestSetsFor` gains a read-only core `newBestSetsWith`, which the guard keeps free of writes and of `getExerciseListCalls`. | Security review S3, N4; first invariant. |
| RD-C-54 | **One category's writes can't overtake each other:** iPhone `useSetVisibility` uses TanStack mutation `scope: { id: "visibility-" + category }`; the web disables a row while its save is pending; tests on both. | Security review S4. |
| RD-C-55 | **Amendment and skill text list the categories explicitly** instead of "outside the owner's showcase". | Security review S5. |
| RD-C-56 | **Copy never contradicts the showcase:** the privacy line, footer and shown-because note say "only what each person chooses to show" and "Nothing else about their training is shown", not "plans are never shown". | Security review S6. |
| RD-C-57 | **Production gates** (runbook §3; Owner notes): (1) **old-build words:** the review's premise that builds 1.0.0 (3)–(5) bundle "shares nothing about your training" was checked and is not so (the lines exist only in Overload 2.0 staging code; `git grep` at `origin/main`, `e617f30`, `2f48887`). The gate becomes: no Production build or OTA ships B's or A5's friend words without C's rewrite, and before release the owner re-runs the check against the exact commit each installed runtime was built from, then either publishes an OTA per affected runtime or a new build, or accepts any outdated line in writing. (2) The privacy policy: Production's `/privacy` says "No other Overload account can see your data", which has been inaccurate since Pitch 27 and 27B (released 2026-11-29: usernames, display names, bios, friendships and sent snapshots are visible to other accounts; RD-C-124). Correct the 27B-era part on Production without waiting for 2.0. RD-C-34's wording, which also names Shown to friends, is on staging (RD-C-122) and must be approved and released with C. (3) The App Store privacy answers. (4) The residual timing channels of RD-C-39, accepted knowingly by the owner. | Security review S7; verified against the repository. |
| RD-C-58 | **Exercise ids come from a scoped `loggedExercise` read** over the logged-exercise ids `newBestSetsWith` returns; `NewBestSetDto` gains no `exerciseId`. | Security review N1. |
| RD-C-59 | **The grant is re-checked after the facts read**; on failure the facts are discarded and the answer is `{}`. | Security review N2. |
| RD-C-60 | **`privacy_chosen_at` stays 27C-only** (search and incoming shares); visibility writes never touch it, so its meaning and 9w's backfill stay intact. Only me is the safe default, so no "chosen" marker is needed. | Security review N3; 27C RD-14. |
| RD-C-61 | **The owner's time zone is validated** with `isValidTimeZone`; an invalid stored value falls back to UTC. | Security review N4. |
| RD-C-62 | **Out-of-order migrations on `overload-dev`:** before applying `9z`, PR 1 proves on the embedded database that a later-added `9y` is applied by `migrate deploy` and that `migrate status` is clean; otherwise the run stops and reports. | Security review N5; CLAUDE.md migration ordering. |
| RD-C-63 | **If security review 2's fixes touch PR 1's code, review 2 is re-run.** | Security review N8. |
| RD-C-64 | **Owner decisions, 2026-12-14 (README OD-16):** OD-C-1 lift names only, never a weight, reps or date, and the owner confirms this is within §7.4 as written; OD-C-2 yes, the all-time finished-workout count to yesterday, opt-in, friends only; OD-C-3 (b), the active block's week only. `phase-3-architecture.md` §7.4 is amended in the program folder for (2) and (3) only ("amended by OD-16 (2026-12-14)"), and the rest of §7.4 stands. Gate 0 is closed: the three categories are built in PR 1. | Owner decision dialog, relayed by the coordinator; README OD-16. |
| RD-C-65 | **No block name anywhere.** Option (c) is dropped from the spec, design, pitch, preview and runbook: no `name` in `ShowcaseDto`, no name in the projection, no row copy about it. A later wish to show it is a new spec with both reviews and an owner decision. | OD-16 (OD-C-3 b); RD-C-50. |
| RD-C-66 | **(PR 1) The library filter reads `exercise.isCustom === false`, not `exercise.userId === null`** (§6.3 steps 3 and 4). The database check (`9_account_ownership_2_enforce`) ties `is_custom` to `user_id IS NOT NULL`, so the two are the same set, and `lib/profile/showcase.ts` sits outside `src/lib/data`, where the account-isolation guard forbids a `userId` token. The select is `exercise { name, isCustom }`. | Existing guard (`account-isolation-guards.test.ts`); DB check constraint. |
| RD-C-67 | **(PR 1) The `performedOn` fallback is bounded by the earlier of the zone's start of today and today's UTC midnight.** `performedOn` is stored as the trained date's UTC midnight, so east of UTC a row dated today would otherwise fall before the zone's `startOfToday`. `newBestSetsWith` takes an optional `performedBefore` for it (defaulting to `finishedBefore`); `completedAt` is still compared with `startOfToday`. Stricter than §6.3, never looser. | RD-C-51's intent ("nothing finished today"). |
| RD-C-68 | **(PR 1) §14.1's "G … not found" and "H … view of A: not found" are read through RD-C-22.** The viewer's own block is answered first, so G (who blocked A) and H (who blocked A, and was blocked by A) read A as blocked, 200 `{}`; F (whom A blocked, and who did not block back) gets the not-found answer, and A's view of G is not found. §14.3 pins the same for `GET /people`. | RD-C-22 (binding table) over the matrix prose; §14.3. |
| RD-C-69 | **(PR 1) §7.1's rewrites of shipped lines in `PROFILE_COPY` and `SETTINGS_COPY` wait for the PRs that draw them (2 to 4).** PR 1 adds `VISIBILITY_COPY` only, because changing a shipped line is a visible change on both clients, and PR 1 has no UI change. RD-C-57's Production gate is unchanged. | RD-C-30; PR 1's "no UI change" scope. |
| RD-C-70 | **(PR 1) `startOfDayInZone(iso, timeZone)` is added to `@overload/shared/plan/calendar`**, a pure helper with no dependency. It is the first instant whose date in the zone is `iso`, found by search, so a midnight that DST skips is handled. Unit-tested across zones and dates. | §6.3 (`startOfToday`); no new dependency. |
| RD-C-71 | **(PR 1) E4 normalizes and refuses the username exactly as `GET /people/{username}` does** (`requireUsername`, then the same `not_found` and words), so a malformed name's status and body are byte-identical (§14.1). | §9.1 E4; N6. |
| RD-C-72 | **(PR 1) `setVisibilityAction` ships in PR 1 with no caller.** It is the web write PR 2 binds, guarded now (`requireAccount()` first) so its auth shape is reviewed with the server in security review 1. | §8.7; §14.4. |
| RD-C-73 | **(PR 1) Two unit suites (`accounts-deletion`, `data-export`) mock `@/lib/db`.** `social-access.ts` now imports the owner read scope, which reaches `account-db.ts`; those suites never use a database. No assertion changed. | Existing pattern (14 unit suites mock it). |
| RD-C-74 | **(PR 1) RD-C-62's out-of-order check is written, not yet run** (`profile-visibility-migration.int.test.ts`, "RD-C-62"), because PR 1 runs no command that writes to a database. It runs with the integration suite on the embedded throwaway Postgres before `9z` is applied to `overload-dev`; if Prisma refuses, `9z` is renamed, never forced. **Done:** the check ran and passed with the integration suite in #520 (151 suites, 2,586 tests) before `9z` was applied to `overload-dev`. | Owner's run rules; RD-C-62. |
| RD-C-75 | **(Review 1, S1) The owner read scope walks every argument before the client.** Relations in `select`, `include`, `_count`, `where` (through AND/OR/NOT and some/every/none/is/isNot), `orderBy` and `cursor` may reach only LoggedSession, LoggedExercise, LoggedSet, Exercise and Mesocycle (from `Prisma.dmmf`); none may leave the shared Exercise; an unknown argument key is refused. Anything else, a `profile` relation in any position included, throws `OwnerScopeViolation` before a query runs. The same gap in `account.db` is a follow-up (Owner notes). | Security review 1 S1; scope.ts's walker pattern. |
| RD-C-76 | **(Review 1, N3, N5) The grant also requires the viewer's username, and `friendShowcase` refuses a suspended viewer as not found** (null) before resolving anyone. A viewer without a username still resolves people exactly as `GET /people` does (RD-C-71), and gets `{}` from the grant. | Review 1 N3, N5. |
| RD-C-77 | **(Review 1, N6; integration run 1) Day-relative showcase tests pin the run's UTC day** (`pinRunDay` in `tests/integration/support/clock.ts`), and the test world's missing username is `nobody_<tag>`: run 1's failures were the test's own `zz_<tag>` naming Z, not a leak. | Integration run 1. |
| RD-C-78 | **(PR 2, amended by the PR 2 review) The rewritten lines, on both clients where they are shared.** `SETTINGS_COPY.privacyIntro`, `PROFILE_COPY.privacyLine(name).rest`, `PROFILE_COPY.noFriendsBody` and `PROFILE_COPY.incomingNote(name)` are rewritten in place to §7.1's words. They are true on both clients now. The iPhone draws them with no source change, and two `apps/mobile` test expectations change: `friends-profile.test.tsx` and `profile.test.tsx`. The owner note has two keys. The web draws `ownerNoteShowcase` with §7.1's words ("What friends see is shown above.", and "…shown here." from 1024 px). The iPhone's `ownerNote.rest` is rewritten in place to "Friends see your name, username and bio, and only what you choose to show them.". §7.1's words would point at a card the iPhone doesn't draw until PR 3, and this wording is true without one. PR 3 moves the iPhone to `ownerNoteShowcase` and removes `ownerNote`. Still untrue until PR 4, on both clients: Help `sharing.ts` lines 16, 35, 48, 62 and 65, the tour's `friends` step (`tour/content.ts:122`), and the B release-note entry (`release-notes/entries.ts:52`), as §16 schedules them. No iPhone line drawn by PR 2's code stays untrue. The doc comments in `apps/mobile/src/profile/Notes.tsx` still quote B's words, and PR 3 updates them. RD-C-57's Production gate is unchanged. | RD-C-30, RD-C-69; PR 2 review (no `apps/mobile` source change; test expectations only). |
| RD-C-79 | **(PR 2) Shown to friends is drawn on the shipped `SegmentedControl` in a new radio mode,** with `role="radiogroup"` and `role="radio"`. Arrow keys move and select, there is one Tab stop, and the accessible name is "{Title}, shown to" (design §8, §10). While its save is in flight a row is `busy`: `aria-disabled`, and every click or key is ignored. A `disabled` button would drop the keyboard focus that just chose it. The island also refuses a second choice for that row in the same tick (RD-C-54). While busy, the in-flight choice is dimmed to `textSecondary` (design §6.1), and nothing reacts to hover. The track is `surfaceRaised`, on the authority of `o2-00-design-governance/design.md:182` ("SegmentedControl: Track `surfaceRaised`"). Design §4's `surfaceInset` is a doc error. | Design §6.1, §8, §10; RD-C-54; `o2-00-design-governance/design.md:182`. |
| RD-C-80 | **(PR 2) The shipped form is drawn as two cards around the section.** The first card holds the name, bio and search switch. The second holds who can send you workouts and Save, tied to the form by `form=`. The section is outside the `<form>` element, so nothing in it reads as waiting for Save. The form's behaviour and its one Save are unchanged. | Design §6.1 (order; RD-C-25); 27B W3. |
| RD-C-81 | **(PR 2) A friend's showcase is read on the server, after the profile read, for `friends` only.** The read goes through a new `getFriendShowcase(account, username)` in `lib/social/profiles.ts`: B's guard keeps every UI directory from importing `social-access.ts`. The page calls it with the stored username. `readPersonShowcase` projects the answer once more through `projectShowcase` before any component sees it. A null answer (the person stopped being visible between the two reads) is drawn as `{}`. The page awaits this read in place, with no streaming: the page already awaits its reads, and one indexed read per friend is cheap. | §8.4, §10.1; B guard (no UI imports `social-access`); server-first. |
| RD-C-82 | **(PR 2) A failed friend read shows the section label and its own line with Retry, and no privacy line** (the preview's "Section failed to load" frame). The privacy line would read as "nothing shown". Between you and the controls are unaffected. | Design §6.2, §8; preview P1. |
| RD-C-83 | **(PR 2) What friends see on You is one `getMyShowcase` read,** started by the page and streamed in two `<Suspense>` boundaries: under the tabs below 1024 px, and in the side column above the owner note from 1024 px. The shipped `OwnerNote` is drawn in both places the same way. Each place has its own anchor (RD-C-89). | Design §6.3, §9; spec §10.1; B's `OwnerNote` pattern. |
| RD-C-84 | **(PR 2) Profile & privacy reads the settings with the page** (`Promise.all`, caught on its own). It does not stream them: the read is one row. A failure draws the section's line with Retry and no control, and the form is unaffected. The route's `loading.tsx` draws the section's three skeleton rows. | Spec §10.1; design §6.1 (fail closed). |
| RD-C-85 | **(PR 2) The save-failure banner has no icon.** The icon map has no warning concept, and adding one is outside C. It is `role="alert"`, in destructive text on a destructive wash. | `overload-design-system` (one icon system; add to the map first). |
| RD-C-86 | **(PR 2) Design §10's spoken sentences are shared words** in `VISIBILITY_COPY`, so PR 3 uses the same ones: `savedSpoken` ("New best sets: shown to friends. Saved.", or "…: only me. Saved."), `bestSpoken`, `blockSpoken` and `countSpoken`. Each tile and row is read as one sentence (visually hidden text), and its visible words and glyph are hidden from assistive technology. | Design §10; `overload-cross-platform` (shared words). |
| RD-C-87 | **(PR 2) Gallery: a new "Shown to friends (C)" section** draws the section's view in each state: all Only me; saved and saving; the failure banner; read failed; loading. It also draws a friend's showcase (all three, and failed), each category alone, the notes and What friends see (shown, nothing shown, failed). It uses `VisibilityRows`, never the live island, because the gallery imports no action (RD-B-77), and its copies carry no page anchor, so no id repeats. Each owner note is drawn under the What friends see card it points at. B's profile section no longer draws the owner note, whose words now point at that card (PR 2 review). B's sections change words too, so all eight `gallery-*` baselines change. The owner regenerates them from the Vercel preview. | Spec §10.3, §17; RD-B-77. |
| RD-C-88 | **(PR 2, amended by the PR 2 review) "See what friends see ›" is the footer note's inline link,** as in B's hidden-from-search note. The preview draws it on its own line inside the note, with the same words, target and order. Its "›" is hidden from assistive technology, so the link is named "See what friends see". It is drawn once per width (RD-C-89), and only one copy is ever displayed. | `ProfileNote` (shipped); design §10; not an OD-2 detail. |
| RD-C-89 | **(PR 2 review) Each copy of What friends see on You has its own anchor, outside its streamed content.** Below 1024 px the copy under the tabs is `#what-friends-see`; from 1024 px the side column's copy is `#what-friends-see-side`. Each id sits on the wrapper outside its `<Suspense>`, with `scroll-mt-6`. `you/loading.tsx` draws both, in the same places, so a client navigation lands while the page loads. The footer link is drawn once per width, `lg:hidden` and `hidden lg:inline`, so it always targets the copy that is displayed. One element can't sit in both columns without changing B's grid, and an anchor inside a `display: none` copy scrolls nowhere. | Design §6.1, §6.3; PR 2 review. |
| RD-C-90 | **(PR 2 review) An owner with no username previews nothing shown.** The grant requires a username (`friendShowcase`; §8.4), so friends receive nothing. You passes `{}` to both copies in place of `getMyShowcase`'s answer when `username` is null, and the nothing-shown note appears (no new words; Profile & privacy's form already asks for a username). This is web only: the mobile API's `GET /me/showcase` is unchanged (no API change in PR 2), and PR 3 applies the same rule on the iPhone's You. | Design principle 4 (the preview is what a friend receives); PR 2 review. |
| RD-C-91 | **(PR 2 review) A friend's tiles go four across by a container query, not the viewport.** The section is `@container`, and its tiles take `@2xl:grid-cols-4` (42rem) only on a friend's profile. From 1024 px the person pane beside the list is ~324 px at 1024 and ~740 px at 1440 (the preview's four across). A viewport `lg:` breakpoint squeezed four ~45 px tiles into the narrow pane. Tailwind 4's container queries are built in, so nothing is added. | Design §6.2 (four across on desktop); preview at 1440; PR 2 review. |
| RD-C-92 | **(PR 3) Shown to friends on the iPhone has its own section label, then the save-failure banner, then the rows on one `GroupedList` card; its footer is the shield-check `ProfileNote` with "See what friends see".** The banner sits under the label, as the preview draws it, which `GroupedList`'s built-in header can't do, and design §6.1's footer is a note with a link, not `GroupedList`'s caption footer. The section sits after the search switch and before Who can send me workouts, outside the header's Save. `GET /me/visibility` starts with `GET /me/social`, not after it (design §8). | Design §6.1, §8; preview S1; spec §11. |
| RD-C-93 | **(PR 3) `ui/SegmentedControl` gains two optional props.** `busy`: every segment is disabled and busy, a press does nothing, and the chosen label dims to secondary text (the web's RD-C-79). Per-option `accessibilityLabel`: each segment reads "New best sets, shown to: Only me", because on iOS the segments are buttons in a `tabbar` whose own label is never spoken (A6 RD-A6-117). The shipped callers pass neither, so they are unchanged. | Design §6.1, §10; A6 RD-A6-117; RD-C-54. |
| RD-C-94 | **(PR 3) `useSetVisibility` moves, rolls back and confirms one category only.** The optimistic update, the rollback on failure and the success's stored value each touch only the mutation's own key in `["visibility"]`, so two rows saving at once never undo each other. The settings are re-read only when no other row's save is in flight, so an answer from before a write never replaces that write's optimistic value. `["my-showcase"]` is marked after every write. The rollback is skipped when a later choice of the same row is queued, and that one's answer decides. | RD-C-54; design §6.1 ("each is its own write"). |
| RD-C-95 | **(PR 3) A friend's section on the iPhone: loading draws the label and two tile shapes and no privacy line; a not-found answer is drawn as `{}` (RD-C-81 parity); the read is repeated when the screen is shown and on pull to refresh.** The privacy line shows only once the answer is known to be empty, so it never appears and then disappears. | Design §6.2, §8; RD-C-38, RD-C-81, RD-C-82. |
| RD-C-96 | **(PR 3) A relationship write drops the cached showcases nobody is looking at and re-reads the one on screen** (`removeQueries({ type: "inactive" })`, then `invalidateQueries`), instead of removing an observed query, which would leave the screen holding an answer that is no longer in the cache. | Spec §11 ("removes `["showcase"]` queries"); RD-C-38. |
| RD-C-97 | **(PR 3) The iPhone's You applies RD-C-90 from your own fields.** A username of null draws nothing shown and sends no `GET /me/showcase`. While your fields are unknown, the card loads; if both of your own reads failed, it draws its failure line, whose Retry re-reads them and the showcase. It never draws a showcase from a guessed username. | RD-C-90; A6 fail closed. |
| RD-C-98 | **(PR 3) The two links between Profile & privacy and You use `?section=`, as Help's (A5).** "Change" and "Choose what friends see" push `/more/profile-social?section=shown-to-friends`. "See what friends see" calls `router.dismissTo("/more?section=what-friends-see&n=…")`: You is the root of the stack Profile & privacy is pushed on, and the nonce makes each tap a new link (RD-B-117). Each screen jumps once per link and then moves VoiceOver to the section's label. The You jump animates unless Reduce Motion is on, as the counts' jump does. Whether `dismissTo` delivers the parameters on a device is a device check. | Design §6.1, §6.3, §7; A5 Help `?section=`; RD-B-117. |
| RD-C-99 | **(PR 3) The iPhone's Profile & privacy keeps its shipped header lines.** `SETTINGS_COPY.privacyIntro` is a web line that the iPhone never drew, and spec §11 doesn't add it. | Spec §11; RD-C-30. |
| RD-C-100 | **(PR 3) `PROFILE_COPY.ownerNote` is removed, as RD-C-78 planned.** Both clients draw `ownerNoteShowcase`, the iPhone its `rest` ("…shown above."). The installed 1.0.0 builds bundle their own copy of the shared words and never call E1–E4, so nothing they render changes. | RD-C-78; RD-C-43. |
| RD-C-101 | **(PR 3) The iPhone drops the bio of an account you blocked on the client too**, whatever the answer holds (defence in depth for RD-C-22). | RD-C-22; design §6.5. |
| RD-C-102 | **(PR 3) `social-privacy-guards.test.ts` pins the iPhone's showcase reach.** Only `api/visibility.ts` names the four request paths. `useShowcase` is called only by `PersonScreen`, for friends only. `useMyShowcase` is called only by `ProfileScreen`, and not without a username. Only `ShowcaseSection` names a showcase key, and it reads exactly the DTO's fields. The showcase files name no weight, rep, date, gym, block identity, person or Pro field, and no screen reads into an answer. | Spec §14.4; RD-C-65. |
| RD-C-103 | **(PR 3 review) A not-found answer newer than a kept answer wins on a person's profile.** TanStack keeps the last answer when a re-read fails, so the iPhone prefers a `not_found` error whose `errorUpdatedAt` is at least the `dataUpdatedAt`. It checks not found before the kept profile, for the profile and for the friend's showcase. Someone who blocked you, or left, after the screen first drew them shows Not found, with no showcase, menu or friend controls. A showcase that alone answers not found is drawn as `{}`. Any other failed re-read keeps the answer on screen. | Spec §14.4 (a hidden account is indistinguishable from none); RD-C-81; RD-C-22. |
| RD-C-104 | **(PR 3 review) `?n=` is read as its first value and compared as a string.** A repeated `n` (or `section`) arrives as a new array each render. `firstParam` in `showcase-links.ts` reads both, `isSectionParam` uses it, and the jump's effect depends on the string, so a link jumps and moves VoiceOver focus once. | Review should-fix 2; A5 `?section=` pattern. |
| RD-C-105 | **(PR 3 review, owner simulator finding) The jump to What friends see waits until the content above the card has settled.** It waits until each read drawn above the card has answered or failed: your fields, the summary, the library, friends, invitations and counts. It then scrolls to the card's last measured place. For `SECTION_SETTLE_MS` (1 s) after the jump, a new layout of the card moves the view to it again without animation. The lifter touching the screen ends that window. The scroll target is clamped to the furthest offset, the content's end plus the bottom safe area and the tab bar (`TAB_BAR_HEIGHT`, now exported from `tour/anchors.tsx`), so the card is never left under the tab bar. Focus still moves once per link. | Review should-fix 3; A6 RD-A6-32 spirit; design §6.3. |
| RD-C-106 | **(PR 3 review) A settings re-read that answers while a row's save is in flight keeps that row's value.** `useMyVisibility`'s query function keeps the cached value of any category with a pending `["visibility", category]` mutation, and the other rows take the read. The save's own answer then decides the row, so a foreground re-read never makes the row flicker back. | Review nit; RD-C-54. |
| RD-C-107 | **(PR 3 review) The rollback-skip branch is tested at the hook.** The screen disables a row while it saves, so it never queues a second write. The hook allows it, so a test pins that a failed write leaves the row alone while a later write of the same row waits. | Review nit; RD-C-54. |
| RD-C-108 | **(PR 3 review) Loading control bars are `surfaceInset`.** `Skeleton` gains an optional `tone="inset"` (default unchanged, `muted`). Shown to friends' loading rows use it, as design §6.1 asks. No other caller changes. | Design §6.1. |
| RD-C-109 | **(PR 3 review) Touch areas are the control's own frame.** `SectionLabel`'s action drops `hitSlop` for a 10-point left padding (the row's right edge is the parent's, where slop takes no touch). `SegmentedControl` moves the track's 2-point inset into each segment's Pressable, which is 44 points tall around the unchanged 40-point face (`segment-face-{value}`), so the look is unchanged and every point answers a tap. The contrast test reads the selected background from the face. | A6 RD-A6-32; review nits. |
| RD-C-110 | **(PR 3 review, second simulator finding) You's programmatic scrolls reach what the lifter can reach by hand.**<br>**Cause.** Fabric's `scrollTo` clamps the offset to `[−contentInset, contentSize − bounds + contentInset]` (RN 0.88, `RCTScrollViewComponentView.mm` `scrollTo:y:animated:`). It reads the scroll view's own `contentInset`, which `contentInsetAdjustmentBehavior="automatic"` leaves at 0, because UIKit adds the safe area and the tab bar as `adjustedContentInset`. So any jump near the end stopped about 83 points (bottom safe area plus tab bar) short of the hand-scroll end. The last cards were left under the tab bar wherever the target was. The native clamp can also apply before a new content size is mounted.<br>**Fix.** You's ScrollView sets `scrollToOverflowEnabled`. A new `scrollWithin` helper clamps each programmatic scroll (the What friends see jump and the Workouts count) to `[0, content − layout + bottom safe area + TAB_BAR_HEIGHT]`, which is the hand-scroll range the tour's `scrollBy` already uses. While a jump is settling, a new content size clamps it again.<br>**Unchanged.** The padding mechanism matches the other tab roots (`TabScreen`: automatic insets plus `paddingBottom: spacing.xxl`), so it is not changed. The friend profile has no programmatic scroll and is not affected. | Review follow-up; RD-C-105; Pitch 21k RD-14. |
| RD-C-111 | **(PR 4) Help follows design §17:** a new `show-to-friends` article ("Choose what friends see") in Friends and sharing, after `what-friends-can-see`, naming the three rows and exactly what each shows, Only me by default, friends only, no public setting, no numbers, no custom exercise, no block name, and workouts finished before today. `add-friends`, `what-friends-can-see`, `your-profile`, `profile-privacy` and `what-overload-keeps` are rewritten with design §17's words where it gives them, each linking to `show-to-friends`. `find-your-way-around` also gains "and what friends see" in its You line, the one other article that described your profile. The catalogue now holds 64 articles (62 on iPhone); Friends and sharing reads 9. | `overload-help-content` ("describe exactly what friends can see under the current rules"); design §17; RD-C-31, RD-C-56. |
| RD-C-112 | **(PR 4) Help's numbers come from the showcase rules.** Two placeholders are added, `showcaseBestsDays` and `showcaseBestsMax`, filled from `SHOWCASE_BESTS_WINDOW_DAYS` and `SHOWCASE_BESTS_MAX`, so the article can't drift from the server. The block's example is in words ("such as week three of six"), because the literal-number guard refuses a typed week number. | `overload-help-content` ("Numbers come from code"); A5 RD-A5-46. |
| RD-C-113 | **(PR 4) Search.** "can friends see my best sets" moves from `your-profile` (B RD-B-142) to `show-to-friends`, whose answer is now "only if you show them". `show-to-friends` carries six questions and the synonyms shown to friends, only me, visibility, showcase, workout count, current block, new best sets and opt in. A shared synonym group is not added: a see/show group would re-rank many other articles. The shipped friend, profile and privacy questions keep their articles. All of this is pinned on both platforms. | A5 spec §8.4; B RD-B-142. |
| RD-C-114 | **(PR 4) A Help destination `shownToFriends`** ("Choose what friends see", the shipped link's words). On the web it is `/settings/privacy#shown-to-friends`, and on iPhone `/more/profile-social?section=shown-to-friends`, the links You's Change already uses (RD-C-89, RD-C-98). What friends see is reached through the shipped `you` destination, with no section. On the web, one link can't name the copy shown at each width (RD-C-89). On the iPhone, whether a Help push to the You stack's root delivers `?section=` is a device check. So the article names the card in words. | Design §17 ("deep links Profile & privacy and You"); RD-C-89, RD-C-98. |
| RD-C-115 | **(PR 4) No new contextual "?".** Profile & privacy's shipped "?" (`settings.privacy` → `profile-privacy`) now covers Shown to friends with a paragraph and a Related link to `show-to-friends`. A second "?" would be a UI change on both clients, outside PR 4's guidance scope. | `overload-help-content` step 4; spec §16 PR 4. |
| RD-C-116 | **(PR 4) Tour: only the `friends` step's body changes,** to design §17's words. It is recorded as a "Tour steps changed" table in design §17 (B's convention, read by `tour-registry.test.ts`). Its anchors (web `you-friends`, iPhone `more-friends`) and the iPhone's spoken label are unchanged. The `you-profile` step ("Only you see your highlights, blocks and workouts.") is kept: it matches the owner note §7.1 keeps. | `overload-onboarding` (no step for a copy change; update stale words); RD-C-32. |
| RD-C-117 | **(PR 4) What's New.** A new "Choose what friends see" entry uses design §17's words verbatim. It is not significant and is internal. Its date is provisional: 2026-12-15, id `2026-12-15-choose-what-friends-see`, re-dated with the other 2.0 entries at Production. B's entry's last sentence is reworded in place to "Friends see only what you choose to show them."; it was never published to Production. | RD-C-33; B RD-B-137; release-notes `entries.ts` rules. |
| RD-C-118 | **Superseded by RD-C-122.** *Was:* **(PR 4, the owner's run rule) `/privacy` is not changed.** RD-C-34 put the proposed wording on staging in PR 4. The owner's instructions for this run say the live policy text changes only with owner approval before Production, so the page stays as it is, and the proposed sentence is in the runbook (§3) and the owner notes. Until it is approved, the staging page's "No other Overload account can see your data" is inaccurate for an account that shows friends a category. RD-C-57's gate (2) is unchanged. | Owner's run instructions (2026-12-15), over RD-C-34's "on staging in PR 4". |
| RD-C-119 | **(PR 4) A guidance guard,** `showcase-guidance.test.ts` (extended by RD-C-123). It scans every Help article on both platforms, every tour body (web and native) and every release note. It fails on any claim that friends see nothing of your training, and on any claim that friends or anyone see more than C allows. It pins `show-to-friends`' facts and its links from the five friend and privacy articles. | Task: "no help article may claim friends can see more than the spec allows, or that friends see nothing". |
| RD-C-120 | **(PR 4) Baselines.** Friends and sharing now reads "9 articles" in the topic grid. That changes all eight `help-public.spec.ts` `help-home-*` baselines and all eight `design-system.spec.ts` `gallery-*` baselines, as spec §17 planned (B RD-B-140). The owner regenerates them from the Vercel preview. `help-topic` (Progress) and `help-article` (`why-deload`) are unchanged. | Spec §17; B RD-B-140. |
| RD-C-121 | **(Security review 2, S2) The bests come back in name order.** `pickRecentBests` still keeps the four lifts with the newest new bests (newest first, then name, at the cut), then returns them sorted by name (locale-independent `<`). Before, the answer was newest first, so a friend could read which lift's best was most recent. The other timing channels stay, accepted as RD-C-39 records. Shared code, so both clients and E4 change together; the clients render the order they get. The gallery's "What friends see" mock now lists its two lifts in name order, which changes only the eight `gallery-*` baselines RD-C-120 already names; the Help baselines change only by the topic count. Review 2 re-checks this change. | Security review 2 (S2); design §6.3 shows names only and promises no order. |
| RD-C-122 | **(Security review 2, the coordinator's override of RD-C-118) The staging `/privacy` carries RD-C-34's amended sentence,** and `PRIVACY_POLICY_UPDATED_ON` moves to 2026-12-15. "What we collect → Account information" gains one line for the profile and friends data that is collected (display name and bio, findability, who can send you workouts, what you show friends, friends and blocks). Production keeps its text until you approve the release: approval stays a Production gate (RD-C-57 (2)). | Coordinator's instruction for security review 2 (2026-12-15), over RD-C-118. |
| RD-C-123 | **(Security review 2, S1) "Only you" covers Highlights, Blocks and Workouts only.** The `your-profile` summary, its first paragraph and its callout lead, the `find-your-way-around` You line and B's release note no longer say the whole profile, the counts or the best sets are seen only by you; each says What friends see shows anything you turn on. `showcase-guidance.test.ts` now also fails on "only you" (or "only by you", "yours alone") within 80 characters of "count" or "best set", and on "only you see this/it". The tour's `you-profile` line ("Only you see your highlights, blocks and workouts.") was already limited and passes. | Security review 2 (S1); RD-C-33. |
| RD-C-124 | **(Security review 2, S3) Production's `/privacy` has been inaccurate since 2026-11-29.** Pitch 27 and 27B made usernames, display names, bios, friendships and sent snapshots visible to other accounts, but the page still says "No other Overload account can see your data". This is not caused by C. You should correct the 27B-era part on Production now, without waiting for Overload 2.0 (runbook §3 (2)). | Security review 2 (S3); verified against `main`'s page. |
| RD-C-125 | **(Security review 2, nit 4) The tour's `you-profile` step is not changed.** Its words were B's (B design §17 table), and they stay true after C because they claim "only you" for Highlights, Blocks and Workouts only. Adding a What friends see pointer would mean a new changed-step row in C design §17, and a longer body on a step whose job is to name the tab. The `friends` step already says friends see only what you choose to show them. | Security review 2 (nit 4, "consider"); RD-C-116. |

## Open Questions

None. The owner answered OD-C-1 to OD-C-3 on 2026-12-14 (OD-16, RD-C-64).

**Owner notes:**

- **Your decisions (2026-12-14, README OD-16):** OD-C-1 lift names only, no numbers or dates (within §7.4 as written); OD-C-2 yes, the workout count to yesterday; OD-C-3 (b), the block's week only. §7.4 is amended for the count and the week only.
- **Decisions made on your behalf:** no Public (RD-C-11); one audience (RD-C-12); columns on `profiles` and migration `9z`, no backfill (RD-C-13 to RD-C-15); separate endpoints (RD-C-19, RD-C-20); immediate save (RD-C-25); the block and suspension fix with no bio (RD-C-22); counts to yesterday (RD-C-51); the timing residue accepted (RD-C-39, RD-C-52, and review 2's two more channels); the bests in name order (RD-C-121); the read-only owner scope (RD-C-53); `privacy_chosen_at` stays 27C's (RD-C-60).
- **Production gates (RD-C-57):** (1) old-build words: builds 1.0.0 (3)–(5) do not bundle the "shares nothing about your training" lines (they are Overload 2.0 staging-only; checked with `git grep`), but no Production build or OTA may ship B's or A5's friend words without C's rewrite. Before release, re-check each installed runtime's source commit and publish an OTA per affected runtime, ship a new build, or accept in writing; (2) the privacy policy: Production's `/privacy` sentence "No other Overload account can see your data" has been inaccurate since Pitch 27 and 27B (RD-C-124); correct that part now, and approve RD-C-34's amended wording, which is on staging (RD-C-122), for C's release; (3) your App Store Connect privacy answers; (4) the residual timing channels (RD-C-39), accepted knowingly.
- **Migration:** `9z` goes to `overload-dev` in PR 1, after review 1 and the out-of-order check. **Production is not authorized**; the runbook lists your steps.
- **Migration naming after `9z`:** the next migration needs a prefix that sorts after `9z` (for example `9za_…`); decide the convention before it is written.
- **Upstream amendments:** `phase-3-architecture.md` §7.4 is amended by OD-16 (done in the docs PR; §7.1's table, §7.2 and §12 question 8 still describe the state before C and may be updated to match); not edited by a run: `docs/planning/prd.md` and `architecture.md` (the showcase and `ProfileVisibility`); `docs/planning/pitch-roadmap.md` (the Overload 2.0 row). `CLAUDE.md` and `overload-design-system` are amended by PR 1 with §20 and §21's text.
- **Linear:** no issues (free-plan limit). The milestone tracks the docs PR (Gate 0 answered) and the four implementation PRs.
- **Follow-up, not in C (security review 1, S1):** "`account.db` relation traversal to other accounts' profile fields". `scopeArgs` ANDs the owner into the top-level `where` only, so a nested `select`/`include`/relation filter from an owned row could reach a related profile's fields (for example through friendships or invitations). No shipped query does this, and C's `OwnerReadScope` refuses it (RD-C-75), but the scoped client itself should refuse relations into another account's rows. A separate ticket and its own review; `scope.ts` is not changed in C.
- **Device checks** (unverified until you run them on the staging OTA): VoiceOver and Dynamic Type on the segmented controls and a friend's section, the save announcement and haptics, the blocked state after the other account blocks back.
- **PR 4 (guidance and closeout, #523):**
  - Help: the new `show-to-friends` article and five rewritten articles, plus one line in `find-your-way-around` (RD-C-111 to RD-C-115).
  - Tour: the `friends` step's words (RD-C-116).
  - What's New: a provisional "Choose what friends see" entry, and B's entry reworded (RD-C-117).
  - A guidance guard (RD-C-119).
  - `/privacy` was first left unchanged (RD-C-118); security review 2 put the amended sentence on staging (RD-C-122).
  - **Security review 2 fixes (same PR):** the bests in name order (RD-C-121; review 2 re-checks it); the staging `/privacy` sentence and date (RD-C-122); "only you" limited to Highlights, Blocks and Workouts (RD-C-123); the pre-existing Production `/privacy` inaccuracy recorded (RD-C-124); the tour's `you-profile` step left as it is (RD-C-125); `CLAUDE.md` §20(b) now names the admin counts and the operator and QA tasks as the other readers.
  - No API, server, migration, dependency, native, `app.config.ts` or `tokens.ts` change, so it is OTA-safe.
- **Closeout: every pending owner check.** None of these was run by a PR; each is unverified until you run it.
  - **Security review 2 (spec §16), before PR 4 merges:**
    - the §16 checklist against the merged phase on staging;
    - a re-confirmation of the §20 (`CLAUDE.md`) and §21 (`overload-design-system`) text against the code;
    - no UI reads a field outside the DTOs;
    - no screen reveals another person's settings;
    - copy says only what is true. That now includes PR 4's Help, tour and What's New words.
    
    If its fixes touch PR 1's code, review 2 is re-run (RD-C-63).
  - **Baselines to regenerate from PR 4's Vercel preview (RD-C-120):**
    - all eight `help-public.spec.ts` `help-home-{390,768,1024,1440}-{light,dark}.png`;
    - all eight `design-system.spec.ts` `gallery-{390,768,1024,1440}-{light,dark}.png`.
    
    Friends and sharing now reads "9 articles". PR 2's gallery change (RD-C-87) is in the same eight gallery files; regenerate them once if PR 2's were not yet regenerated.
  - **Web, PR 2 (staging, two befriended dev accounts A and B; 390, 820 and 1440 px, light and dark):**
    - Profile & privacy → Shown to friends sits between the search switch and Who can send you workouts, with three rows at Only me. Each row saves at once (Saving…, then Saved), survives a reload, and is reachable by Tab and the arrow keys.
    - A's showcase on B's view of A's profile: lift names only, "Week N of M" and the count, then the shown-because note, with no block name, numbers or dates.
    - With every row Only me, B's view of A is identical to a friend with nothing to show.
    - What friends see on You sits under the tabs below 1024 px and in the side column from 1024 px. Change and Choose what friends see open the section.
    - A third account C sees no showcase.
    - The gallery's Shown to friends (C) section looks right in both themes.
  - **iPhone, PR 3 (staging OTA d77f3a12):** PR 3's seven checks:
    - Saving…, Saved, the haptics and the spoken sentence;
    - the rollback and banner with the network off;
    - "See what friends see" and "Change": whether `dismissTo` carries `?section=` on a device;
    - the friend's section and its refresh;
    - unfriend, and block without a bio;
    - Dynamic Type, Bold Text, Increase Contrast, Reduce Motion and both themes;
    - no username.

    Also run the runbook §2 checks, including "Today doesn't show".
  - **PR 4, both clients:**
    - Help → Friends and sharing lists "Choose what friends see" between "What friends can see" and "What your profile shows".
    - Its "Choose what friends see" link opens Profile & privacy at Shown to friends (web anchor; iPhone `?section=`, a device check). "Open You" opens You.
    - Searching "can friends see my best sets" or "hide my training from friends" lands on it.
    - Take a tour → Share with a friend → Friends reads "…Friends see only what you choose to show them."
    - What's New lists "Choose what friends see" with no dialog.
  - **Unverified for all of phase C:**
    - No local `next build` was run for any C PR; the staging deploy is the build check.
    - No simulator or device check was run by PR 4.
    - The integration suite ran on PR 1 (151 suites, 2,586 tests), on PR 2's first commit, and on PR 4's security review 2 fixes (RD-C-121 changes the shared bests order the server returns). PR 3 changes no server code.
- **Closeout: Production gates** (RD-C-57; runbook §3). Each must be settled before C reaches Production:
  1. **`9z`:** applied to `overload-dev` only. Production is a human step from runbook §4, after a backup, in migration order with `9x` and, if approved for the same release, `9y`.
  2. **The privacy policy:**
     - **Now, without waiting for 2.0 (RD-C-124):** Production's `/privacy` has said "No other Overload account can see your data" since Pitch 27 and 27B (2026-11-29) made usernames, display names, bios, friendships and sent snapshots visible to other accounts. Correct that part on Production.
     - **With C (RD-C-122):** staging's `/privacy` now says "No other Overload account can see your data, except your username, display name and bio, to people who can open your profile; the workouts and blocks you choose to send; and anything you turn on under Shown to friends, which only your friends see.", lists the profile and friends data under Account information, and is dated 2026-12-15. Approve it, or your own wording, before C's release; Production keeps its text until then.
  3. **App Store privacy answers:** review App Store Connect's privacy label, because showing training information to other users of the app may change it.
  4. **Installed-build wording:**
     - No Production build or OTA may ship B's or A5's friend words without C's rewrite, including PR 4's Help, tour and What's New words.
     - Before release, re-run the `git grep` in runbook §3 against the commit each installed runtime was built from.
     - Then publish an OTA per affected runtime, ship a new build, or accept the outdated words in writing.
  5. **Re-dating:** the "Choose what friends see" and B release notes, with the other 2.0 entries (runbook §5).
  6. **Residual timing channels (RD-C-39), accepted knowingly:** a friend who looks daily learns which lift got a new best and on which day (it appears the day after the workout and drops off about 31 days later unless newer bests push it out), and sees a block's activation, start or archive the same day, with the weekly rollover revealing the block's start weekday. The name order (RD-C-121) removes only what the answer's order revealed.
- **Closeout: follow-ups.**
  - **`account.db` relation traversal (security review 1, S1):** `scopeArgs` ANDs the owner into the top-level `where` only. A nested `select`, `include` or relation filter from an owned row could reach a related profile's fields, for example through friendships or invitations.
    - No shipped query does this, and `OwnerReadScope` refuses it (RD-C-75).
    - The scoped client itself should refuse relations into another account's rows. That is a separate ticket and its own review; `scope.ts` is not changed in C.
  - **Upstream amendments, not edited by a run:**
    - `phase-3-architecture.md` §7.1's table, §7.2 and §12 question 8;
    - `docs/planning/prd.md` and `architecture.md` (the showcase and `ProfileVisibility`);
    - `docs/planning/pitch-roadmap.md` (the Overload 2.0 row).
  - **Migration naming after `9z`:** decide the prefix convention (for example `9za_…`) before the next migration is written.

## Future considerations

- Weights on best sets would need §7.4 amended again (you chose names only).
- A friend count, as its own category.
- Per-friend audiences, if lifters ask.
- Progress cards already let a lifter share a specific number deliberately, outside the app.
