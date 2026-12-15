# Overload 2.0 · C — Granular Social Privacy (runbook)

What the owner does outside the codebase. Nothing here is done by a run. **Production is not authorized** for Overload 2.0; the Production steps below are for the future, owner-approved coordinated release.

Spec: [spec.md](spec.md) (§6.1 the migration, §16 the gates, §20 the `CLAUDE.md` amendment, Owner notes).

## 1. Staging (overload-dev): done by the run, listed for your record

1. PR 1 passes **security review 1** (spec §16).
2. The run applies `9z_profile_visibility` to `overload-dev` with the shipped development migration flow, after the environment identity guards (OVE-111). It never targets Production.
3. PR 1 merges into `staging`; the staging web deploy runs against `overload-dev`.

Check after step 2 (optional, read-only, in the `overload-dev` SQL editor):

```sql
-- Every profile starts at only_me for all three categories.
select recent_bests_visibility, current_block_visibility, workout_count_visibility, count(*)
from profiles group by 1, 2, 3;

-- RLS is still on for profiles (no new table was created).
select relrowsecurity from pg_class where relname = 'profiles';
```

Expected: one row `only_me | only_me | only_me | <all profiles>`, and `true`.

## 2. Your staging checks (unverified until you run them)

With two `overload-dev` accounts made by `npm run dev:test-account`, befriended in the app (A and B), on the staging web and the staging OTA:

1. **Default.** On B, open A's profile: no "Shown by" section; the privacy line reads "…and only what each person chooses to show…".
2. **Turn one on.** On A, Settings → Profile & privacy → Shown to friends → Current block → Friends. "Saved" appears. On B, refresh A's profile: "Shown by {A}" shows the block's name and week only. On A, You → What friends see shows the same.
3. **Everything on.** On A, set all three to Friends. On B: up to four lift names with "New best set" and no numbers or dates; the block row; the workout count. Nothing else (no weights, dates, gyms, goals, sessions).
4. **Not a friend.** Make a third account C that sends A a request (or that A finds by search). C opens A's profile: no section, whatever A chose.
5. **Unfriend and block.** B removes A: B's view of A loses the section at once. A blocks B: B reads "We couldn't find that person."
6. **Block fix.** A blocks C; C then blocks A back. On A, Friends → Blocked accounts shows C, and C's profile reads "You blocked this account." with Unblock and no bio, exactly as before C blocked back.
7. **Off again.** On A, set everything to Only me: B's view of A shows no section; A's You card reads "Friends see your name, username and bio. Nothing about your training is shown."
8. **iPhone device checks:** VoiceOver on the segmented controls and the save announcement, Dynamic Type at accessibility sizes on a friend's section, the haptics.

## 3. Before Production (future, separate owner approval)

Decide first (spec Owner notes):

- the privacy-policy wording (RD-C-34);
- whether best-set weights are ever shown (needs an amendment of architecture §7.4 first; not part of this release);
- your App Store Connect privacy answers, if showing data to other users of the app changes them;
- the upstream doc amendments listed in the spec's Owner notes.

## 4. Production migration (future; a human step, from this runbook only)

`9z` ships with the coordinated Overload 2.0 release, after `9x_planned_added_exercises` (A3b) and `9y_weight_units` (A4c). Prisma applies migrations in name order; never apply `9z` by hand ahead of `9y`.

1. **Confirm the release branch** contains the approved C commits and that `prisma/migrations/` holds, in order, `9x_planned_added_exercises`, `9y_weight_units` (if A4c is approved for the same release) and `9z_profile_visibility`, and nothing unapproved between them. If an approved migration can't ship without an unapproved one, stop (CLAUDE.md).
2. **Take a backup** of the Production database immediately before (Supabase dashboard → Database → Backups, or `pg_dump` with the Production `DIRECT_URL` from your own secure store). Note its time.
3. **Apply** with the shipped Production migration procedure (`prisma migrate deploy` against the Production `DIRECT_URL`), from your own machine. Expect the three migrations above to report as applied.
4. **Verify** (read-only, Production SQL editor): the two queries in §1 — every profile `only_me` ×3, and `relrowsecurity = true` for `profiles`.
5. **Then** merge and deploy the release PR (never before the migration: the web code selects the new columns).
6. **Smoke test** with two Production accounts you own: steps 1, 2 and 7 of §2.

**Rollback** (only if the release must be withdrawn, and only after the web code that reads the columns is rolled back):

```sql
-- Removes Overload 2.0 C's settings. Lifters' choices are lost; no training data is touched.
alter table "profiles"
  drop column "recent_bests_visibility",
  drop column "current_block_visibility",
  drop column "workout_count_visibility";
drop type "ProfileVisibility";
delete from "_prisma_migrations" where migration_name = '9z_profile_visibility';
```

## 5. After Production

- Re-date the release notes "Choose what friends see" and B's entry with the other 2.0 entries.
- The iPhone UI reaches lifters only through a Production OTA or a new TestFlight build, each your own step. Builds without it keep working and simply don't show the section.
