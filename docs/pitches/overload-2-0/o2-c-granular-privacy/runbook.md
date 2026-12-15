# Overload 2.0 · C — Granular Social Privacy (runbook)

What the owner does outside the codebase. Nothing here is done by a run. **Production is not authorized** for Overload 2.0; the Production steps below are for the future, owner-approved coordinated release.

Spec: [spec.md](spec.md) (§6.1 the migration, §16 the gates, §20 the `CLAUDE.md` amendment, Owner notes).

## 0. Gate 0: your answers (before any implementation)

PR 1 does not start until you answer these in writing (spec Owner notes, RD-C-46). Each is a conflict with architecture §7.4, so either amend §7.4 or accept the spec's reading explicitly.

| # | Question | Options |
|---|---|---|
| OD-C-1 | May friends see a best set's weight × reps? | No (recommended for now) · Yes, after you amend §7.4 ("never per-set weights") |
| OD-C-2 | May friends see your workout count (all time, counted to yesterday)? | No · Yes (amend §7.4's "Counts on your own profile are yours alone", or accept in writing that a per-category opt-in satisfies it) |
| OD-C-3 | May friends see your current block? | (a) No · (b) the week only, "Week 3 of 6" · (c) the week and the block's name as typed (free text; a new block's name is shown without asking again) |
| Baseline | Library lift names with a new best set, no numbers or dates | Confirm, or decline (C then ships only the block fix) |

A docs commit records your answers as Resolved Decisions and removes every declined category from the spec, design, preview and migration before PR 1 starts.

## 1. Staging (overload-dev): done by the run, listed for your record

1. PR 1 passes **security review 1** (spec §16).
2. PR 1 adds the `CLAUDE.md` and design-system amendments (spec §20, §21) as its last commit.
3. The run proves on the embedded test database that `9z` applied before `9y` still lets a later `9y` apply with `prisma migrate deploy` and leaves `prisma migrate status` clean (RD-C-62). If not, it stops and reports.
4. The run applies `9z_profile_visibility` to `overload-dev` with the shipped development migration flow, after the environment identity guards (OVE-111). It never targets Production.
5. PR 1 merges into `staging`; the staging web deploy runs against `overload-dev`.

**On `overload-dev`, `9z` is applied before `9y_weight_units` exists** (A4c is in review and not applied anywhere). That is expected: `9z` does not depend on `9y`. When A4c later lands, its `9y` is applied after `9z` there; step 3 proves Prisma accepts it.

Check after step 4 (optional, read-only, in the `overload-dev` SQL editor; list only the columns that were built):

```sql
-- Every profile starts at only_me for every built category.
select recent_bests_visibility, count(*) from profiles group by 1;
-- and, only if built: workout_count_visibility, current_block_visibility

-- RLS is still on for profiles (no new table was created).
select relrowsecurity from pg_class where relname = 'profiles';
```

Expected: one row `only_me | <all profiles>` per built column, and `true`.

## 2. Your staging checks (unverified until you run them)

With two `overload-dev` accounts made by `npm run dev:test-account`, befriended in the app (A and B), on the staging web and the staging OTA. Skip the steps for categories you declined.

1. **Default.** On B, open A's profile: no "Shown by" section; the privacy line reads "…and only what each person chooses to show them."
2. **Turn one on.** On A, Settings → Profile & privacy → Shown to friends → New best sets → Friends. "Saved" appears. On B, refresh A's profile: "Shown by {A}" shows lift names with "New best set", and no numbers or dates. On A, You → What friends see shows the same.
3. **Today doesn't show.** On A, finish a workout with a new best on a lift not yet shown. On B: that lift and the extra workout do not appear until A's next day.
4. **Everything on.** On A, set every row to Friends. On B: up to four lift names; if built, "Week N of M" (no block name unless you chose OD-C-3 c) and the workout count. Nothing else (no weights, dates, gyms, goals, sessions).
5. **Not a friend.** Make a third account C that sends A a request (or that A finds by search). C opens A's profile: no section, whatever A chose.
6. **Unfriend and block.** B removes A: B's view of A loses the section at once. A blocks B: B reads "We couldn't find that person."
7. **Block fix.** A blocks C; C then blocks A back. On A, Friends → Blocked accounts shows C, and C's profile reads "You blocked this account." with Unblock and no bio, exactly as before C blocked back.
8. **Off again.** On A, set everything to Only me: B's view of A shows no section; A's You card reads "Friends see your name, username and bio. Nothing about your training is shown."
9. **iPhone device checks:** VoiceOver on the segmented controls and the save announcement, Dynamic Type at accessibility sizes on a friend's section, the haptics, and tapping one row twice quickly (it ends on the last choice).

## 3. Production gates (future, separate owner approval)

Each must be settled before C goes to Production (spec RD-C-57):

1. **Words in iPhone builds.** The lines that say friends see nothing of your training ("Being friends shares nothing about your training", "Accepting shares nothing about your training", "Workouts, records, plans and gyms are never shown, even to friends", the Help articles) are Overload 2.0 staging code (B, A5). They are **not** in builds 1.0.0 (3) to (5): `git grep` at `origin/main`, `e617f30` and `2f48887` finds none. So:
   - no Production build or OTA may ship B's or A5's friend words without C's rewrite (ship them together);
   - before the release, re-run the check against the exact commit each installed runtime was built from (`git grep -n -i "shares nothing\|nothing about your training\|never shown, even to friends" <commit> -- apps/mobile packages`);
   - if any runtime does carry such a line, publish a Production OTA with C's words to **each** affected runtime, ship a new build, or accept in writing that it shows outdated words until updated.
2. **Privacy policy.** The live `/privacy` page says "No other Overload account can see your data", which stops being true once a friend can see a category. Approve the wording in spec RD-C-34 (or your own) and release it with C.
3. **App Store privacy answers.** Review your App Store Connect privacy "nutrition label": showing training information to other users of the app may change your answers.
4. **Upstream docs** in the spec's Owner notes (architecture §7.1, §7.2, §7.4 per your Gate 0 answers; prd; architecture; pitch-roadmap).
5. **Best-set weights** are not part of this release under any answer to OD-C-1.

## 4. Production migration (future; a human step, from this runbook only)

`9z` ships with the coordinated Overload 2.0 release, after `9x_planned_added_exercises` (A3b) and `9y_weight_units` (A4c, if approved for the same release). Prisma applies pending migrations in name order. On Production, unlike `overload-dev`, none of the three is applied yet, so they apply in order.

1. **Confirm the release branch** contains the approved C commits and that `prisma/migrations/` holds, in order, `9x_planned_added_exercises`, `9y_weight_units` (if A4c is approved for the same release) and `9z_profile_visibility`, and nothing unapproved between them. If an approved migration can't ship without an unapproved one, stop (CLAUDE.md). If A4c is not in the release, `9z` ships without `9y`, and `9y` is applied after it later, as on `overload-dev` (step 3 of §1 proved that works).
2. **Take a backup** of the Production database immediately before (Supabase dashboard → Database → Backups, or `pg_dump` with the Production `DIRECT_URL` from your own secure store). Note its time.
3. **Apply** with the shipped Production migration procedure (`prisma migrate deploy` against the Production `DIRECT_URL`), from your own machine. Expect the migrations above to report as applied, then `prisma migrate status` to report no pending or failed migration.
4. **Verify** (read-only, Production SQL editor): the two queries in §1 — every built column `only_me`, and `relrowsecurity = true` for `profiles`.
5. **Then** merge and deploy the release PR (never before the migration: the web code selects the new columns).
6. **Smoke test** with two Production accounts you own: steps 1, 2 and 8 of §2.

**Rollback** (only if the release must be withdrawn, and only after the web code that reads the columns is rolled back; drop only the columns that were built):

```sql
-- Removes Overload 2.0 C's settings. Lifters' choices are lost; no training data is touched.
alter table "profiles"
  drop column "recent_bests_visibility"
  -- , drop column "workout_count_visibility"   (if built)
  -- , drop column "current_block_visibility"   (if built)
  ;
drop type "ProfileVisibility";
delete from "_prisma_migrations" where migration_name = '9z_profile_visibility';
```

## 5. After Production

- Re-date the release notes "Choose what friends see" and B's entry with the other 2.0 entries.
- The iPhone UI reaches lifters only through a Production OTA or a new TestFlight build, each your own step (and §3 item 1 decides which). Builds without it keep working and simply don't show the section.
