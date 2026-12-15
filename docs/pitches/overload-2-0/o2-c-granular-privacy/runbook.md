# Overload 2.0 · C — Granular Social Privacy (runbook)

What the owner does outside the codebase. Nothing here is done by a run. **Production is not authorized** for Overload 2.0; the Production steps below are for the future, owner-approved coordinated release.

Spec: [spec.md](spec.md) (§6.1 the migration, §16 the gates, §20 the `CLAUDE.md` amendment, Owner notes).

## 0. Gate 0: your answers (answered 2026-12-14)

You answered through the decision dialog; they are binding as README OD-16 and spec RD-C-64.

| # | Question | Your answer |
|---|---|---|
| OD-C-1 | May friends see a best set's weight × reps? | No. Lift names only, no weight, reps or date; within §7.4 as written |
| OD-C-2 | May friends see your workout count? | Yes: the all-time finished-workout count, counted to yesterday, opt-in and friends only. Amends §7.4 for this one count |
| OD-C-3 | May friends see your current block? | (b) The week only, "Week 3 of 6". Never its name, sessions or exercises. Narrowly amends §7.4 |

`phase-3-architecture.md` §7.4 carries the amendment ("amended by OD-16 (2026-12-14)"). Implementation may start.

## 1. Staging (overload-dev): done by the run, listed for your record

1. PR 1 passes **security review 1** (spec §16).
2. PR 1 adds the `CLAUDE.md` and design-system amendments (spec §20, §21) as its last commit.
3. The run proves on the embedded test database that `9z` applied before `9y` still lets a later `9y` apply with `prisma migrate deploy` and leaves `prisma migrate status` clean (RD-C-62). If not, it stops and reports.
4. The run applies `9z_profile_visibility` to `overload-dev` with the shipped development migration flow, after the environment identity guards (OVE-111). It never targets Production.
5. PR 1 merges into `staging`; the staging web deploy runs against `overload-dev`.

**On `overload-dev`, `9z` is applied before `9y_weight_units` exists** (A4c is in review and not applied anywhere). That is expected: `9z` does not depend on `9y`. When A4c later lands, its `9y` is applied after `9z` there; step 3 proves Prisma accepts it.

Check after step 4 (optional, read-only, in the `overload-dev` SQL editor):

```sql
-- Every profile starts at only_me for all three categories.
select recent_bests_visibility, workout_count_visibility, current_block_visibility, count(*)
from profiles group by 1, 2, 3;

-- RLS is still on for profiles (no new table was created).
select relrowsecurity from pg_class where relname = 'profiles';
```

Expected: one row `only_me | only_me | only_me | <all profiles>`, and `true`.

## 2. Your staging checks (unverified until you run them)

With two `overload-dev` accounts made by `npm run dev:test-account`, befriended in the app (A and B), on the staging web and the staging OTA. 
1. **Default.** On B, open A's profile: no "Shown by" section; the privacy line reads "…and only what each person chooses to show them."
2. **Turn one on.** On A, Settings → Profile & privacy → Shown to friends → New best sets → Friends. "Saved" appears. On B, refresh A's profile: "Shown by {A}" shows lift names with "New best set", and no numbers or dates. On A, You → What friends see shows the same.
3. **Today doesn't show.** On A, finish a workout with a new best on a lift not yet shown. On B: that lift and the extra workout do not appear until A's next day. Then, on A, answer an earlier missed day with **Log it late** and finish it: on B, the count and the bests stay unchanged until A's next day too.
4. **Everything on.** On A, set every row to Friends. On B: up to four lift names, "Week N of M" with no block name anywhere, and the workout count. Nothing else (no weights, dates, gyms, goals, sessions).
5. **Not a friend.** Make a third account C that sends A a request (or that A finds by search). C opens A's profile: no section, whatever A chose.
6. **Unfriend and block.** B removes A: B's view of A loses the section at once. A blocks B: B reads "We couldn't find that person."
7. **Block fix.** A blocks C; C then blocks A back. On A, Friends → Blocked accounts shows C, and C's profile reads "You blocked this account." with Unblock and no bio, exactly as before C blocked back.
8. **Off again.** On A, set everything to Only me: B's view of A shows no section; A's You card reads "Friends see your name, username and bio. Nothing about your training is shown."
9. **iPhone device checks:** VoiceOver on the segmented controls and the save announcement, Dynamic Type at accessibility sizes on a friend's section, the haptics, and tapping one row twice quickly (it ends on the last choice).
10. **Guidance (PR 4), on both clients:**
    - Help → Friends and sharing lists "Choose what friends see" after "What friends can see".
    - Its "Choose what friends see" link opens Profile & privacy at Shown to friends. On iPhone this is the `?section=` link, a device check.
    - Its "Open You" link opens You.
    - A search for "can friends see my best sets" lands on it.
    - Take a tour → Share with a friend: the Friends step reads "Find people by username and accept requests. Friends see only what you choose to show them."
    - What's New lists "Choose what friends see" (no dialog), and B's entry ends "Friends see only what you choose to show them."
11. **Baselines:** regenerate the eight `help-home-*` and eight `gallery-*` screenshots from PR 4's Vercel preview. Friends and sharing now reads "9 articles" (spec RD-C-120).

## 3. Production gates (future, separate owner approval)

Each must be settled before C goes to Production (spec RD-C-57):

1. **Words in iPhone builds.** The lines that say friends see nothing of your training ("Being friends shares nothing about your training", "Accepting shares nothing about your training", "Workouts, records, plans and gyms are never shown, even to friends", the Help articles) are Overload 2.0 staging code (B, A5). They are **not** in builds 1.0.0 (3) to (5): `git grep` at `origin/main`, `e617f30` and `2f48887` finds none. So:
   - no Production build or OTA may ship B's or A5's friend words without C's rewrite (ship them together);
   - before the release, re-run the check against the exact commit each installed runtime was built from (`git grep -n -i "shares nothing\|nothing about your training\|never shown, even to friends" <commit> -- apps/mobile packages`);
   - if any runtime does carry such a line, publish a Production OTA with C's words to **each** affected runtime, ship a new build, or accept in writing that it shows outdated words until updated.
2. **Privacy policy.** The `/privacy` page says "No other Overload account can see your data", which stops being true once a friend can see a category. No run changes it (spec RD-C-118), so the staging page says it too until you approve a change. The proposed sentence (spec RD-C-34) is below. Approve it or your own wording for "Who we share it with" (`apps/web/src/app/(marketing)/privacy/page.tsx`). Move `PRIVACY_POLICY_UPDATED_ON` with it, and release it with C.

   > We don't sell or rent your personal information, and we don't share it for advertising. No other Overload account can see your data, except what you choose to show: your username, display name and bio, the workouts you send, and anything you turn on under Shown to friends, which only your friends see. We share information only with the service providers below, …

   Only the second sentence is new. The rest of the paragraph is unchanged.
3. **App Store privacy answers.** Review your App Store Connect privacy "nutrition label": showing training information to other users of the app may change your answers.
4. **Upstream docs** in the spec's Owner notes (§7.4 is already amended by OD-16; §7.1's table, §7.2 and §12 question 8 may be brought in line; prd; architecture; pitch-roadmap).
5. **Best-set weights and block names** are not part of this release (OD-16).

## 4. Production migration (future; a human step, from this runbook only)

`9z` ships with the coordinated Overload 2.0 release, after `9x_planned_added_exercises` (A3b) and `9y_weight_units` (A4c, if approved for the same release). Prisma applies pending migrations in name order. On Production, unlike `overload-dev`, none of the three is applied yet, so they apply in order.

1. **Confirm the release branch** contains the approved C commits and that `prisma/migrations/` holds, in order, `9x_planned_added_exercises`, `9y_weight_units` (if A4c is approved for the same release) and `9z_profile_visibility`, and nothing unapproved between them. If an approved migration can't ship without an unapproved one, stop (CLAUDE.md). If A4c is not in the release, `9z` ships without `9y`, and `9y` is applied after it later, as on `overload-dev` (step 3 of §1 proved that works).
2. **Take a backup** of the Production database immediately before (Supabase dashboard → Database → Backups, or `pg_dump` with the Production `DIRECT_URL` from your own secure store). Note its time.
3. **Apply** with the shipped Production migration procedure (`prisma migrate deploy` against the Production `DIRECT_URL`), from your own machine. Expect the migrations above to report as applied, then `prisma migrate status` to report no pending or failed migration.
4. **Verify** (read-only, Production SQL editor): the two queries in §1 — all three columns `only_me`, and `relrowsecurity = true` for `profiles`.
5. **Then** merge and deploy the release PR (never before the migration: the web code selects the new columns).
6. **Smoke test** with two Production accounts you own: steps 1, 2 and 8 of §2.

**Rollback** (only if the release must be withdrawn, and only after the web code that reads the columns is rolled back):

```sql
-- Removes Overload 2.0 C's settings. Lifters' choices are lost; no training data is touched.
alter table "profiles"
  drop column "recent_bests_visibility",
  drop column "workout_count_visibility",
  drop column "current_block_visibility";
drop type "ProfileVisibility";
delete from "_prisma_migrations" where migration_name = '9z_profile_visibility';
```

## 5. After Production

- Re-date the release notes "Choose what friends see" (`2026-12-15-choose-what-friends-see`, provisional) and B's entry with the other 2.0 entries. Change each id with its date.
- The iPhone UI reaches lifters only through a Production OTA or a new TestFlight build, each your own step (and §3 item 1 decides which). Builds without it keep working and simply don't show the section.
