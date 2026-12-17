# GainPeak 2.0 · E — Rebrand, Balanced Design, Corrections & Weight Units (runbook)

What you do outside the codebase for phase E. Runs do everything else on `staging` and `overload-dev`. **Nothing here authorizes Production** (OD-14 stands; spec §1).

## 1. Staging (done by the runs, listed for your record)

| Slice | What lands on staging | Your device impact |
|---|---|---|
| E0 | Governance docs, the masters in `docs/rebrand/gainpeak/source/`, the Balanced handoff in `docs/design/round3/`, OD-17 and OD-18, skills, CLAUDE.md and the A4c upstream amendments | None |
| E1 | GainPeak tokens, icons, splash, name, lockup, progress-card mark | **A new staging development build** (§2) |
| E2–E6, E8 | Balanced screens, UX-02/03, copy, pagination, You, tours, kg | Staging OTAs on the new runtime |
| E7 | Landing photo bands | Web only |
| E8a | Migration `9y_weight_units` on **overload-dev only**, after an independent migration review | None |
| E9 | Real screenshots and the OG image from staging, closeout | Web only |

Your root files (`gainpeak-symbol-master.svg`, the three `photo-*-master.jpg`, `photo-licences.md`, `overload-round3-handoff/`) stay untracked and untouched. The committed copies in `docs/` are the permanent record (RD-E-5).

## 2. Install the new staging development build (after E1)

The app icon, splash, display name ("GainPeak Dev") and the photo permission text are compiled into the app. E1 also bundles Geist Light (300) for the greeting and changes the splash colours, so the runtime fingerprint moves. Older development builds stay on their last compatible OTA and won't show phase E.

1. When the E1 PR says the staging development build is ready, open its EAS link on your iPhone and install it. It replaces "Overload Dev" (same bundle ID `app.overloadtraining.dev`, so sign-in and settings carry over).
2. Check on the Home Screen: the GainPeak Dev name, the charcoal icon with the blue Twin Peak, and the dark and tinted variants (long-press the Home Screen → Edit → Customize → Dark, then Tinted).
3. Open the app in light and dark: the splash is the symbol on off-white / charcoal.
4. You → Settings → Diagnostics: confirm the staging API origin and the runtime that the E1 PR names.
5. Later OTAs (E2 onward) target this runtime. If a PR says "published to staging", reopen the app twice to pick it up.

Nothing here touches TestFlight, the `production` channel or App Store Connect.

## 3. Focused acceptance pass (placeholder, completed at closeout)

E9 replaces this section with the exact checklist, limited to what phase E changed. It will cover at least:

- [ ] **Brand:** name, icon (light, dark, tinted), splash, Today mark, sign-in, web favicon, tab icon, Add to Home Screen icon, manifest, progress cards, OG image.
- [ ] **Balanced Today** against `docs/design/round3/shots/r3a-today-*` (light and dark), with the Spotlight, invitation, rest-day and in-progress states still present.
- [ ] **Balanced Workout** against `r3a-workout-*` and `r3a-workoutKb-*`: numerals centred, no jump on focus, weight and reps symmetrical, long values fit; no "Next" on upcoming sets; Up next, All exercises, Add exercise, swipe, Log set and Finish unchanged.
- [ ] **Other screens** look Balanced and work as accepted, including desktop.
- [ ] **Pagination:** History workouts with month and year filters, Exercise History rep records and sessions, Plan library, friends, shared; back from a detail restores the page.
- [ ] **You:** three blocks + View all blocks, four workouts + View workout history, "Goals" on one line.
- [ ] **Tours:** started from Help, each returns to Help on finish, skip and dismiss.
- [ ] **Landing:** three photo bands, readable in light and dark, at phone and desktop widths.
- [ ] **Effort photo lettering (RD-E-89):** on the effort band, confirm the faint generated pseudo-lettering on the lifter's belt and the nearest plate is acceptable as it is. It is not retouched without your approval; if you want it removed, supply a corrected master under the same name.
- [ ] **Weight units:** switch to kg and back; a kg set reads back exactly; history, records, goals and cards follow; nothing logged changes. The iPhone steps are in §8.
- [ ] **Entitlements:** "Pro — Complimentary" on your account; genuine Free on the non-staging preview; nothing starts a checkout.
- [ ] Reduce Motion, Reduce Transparency, larger text, light, dark and system.

## 4. Owner decisions (none blocks staging)

| # | Decision | Default until you decide |
|---|---|---|
| OQ-E-1 | **Photo resolution.** The masters are 1672 × 941, not the 3840 × 2160 the brief asked for. If the bands look soft on a large display, supply higher-resolution originals under the same names in `docs/rebrand/gainpeak/source/` and a run reruns `npm run brand:photos` (`scripts/brand/derive-photos.mjs`). | Ship at source resolution, never upscaled (RD-E-30) |
| OQ-E-2 | **Legal identity.** The privacy policy and terms will name the service "GainPeak (formerly Overload)" at first mention, with their dates unchanged. Before Production, decide the legal name, the effective date and the support address. | Dates and support address unchanged (RD-E-50) |
| OQ-E-3 | **Contrast shades.** Text-bearing blue `#2563EB` (buttons, today) and, after E0's check (design.md §4.5), light-mode link blue `#1D4ED8` and light-mode green text `#166534`. All are shades of the approved blue and green families, chosen so text passes 4.5:1. Confirm them in the acceptance pass. | Use them |
| OQ-E-4 | **External branding** (§5). | Deferred |

## 5. Deferred external branding (not done by any run)

Each needs your separate authorization; none is part of phase E:

- **Domain:** `overloadtraining.app` stays. No GainPeak domain is invented.
- **Support email:** `support@overloadtraining.app` stays in the product.
- **Supabase Auth:** email templates, the sender name (`sender_name` is commented out in `apps/web/supabase/config.toml`) and the SMTP "from" name, on both projects' dashboards.
- **Stripe:** product name, statement descriptor, Checkout and Customer Portal branding.
- **App Store Connect:** app name, subtitle, icon, screenshots, privacy answers and TestFlight "What to Test".
- **Expo/EAS:** the project's display name in the Expo dashboard (identifiers stay: RD-E-60).
- **Discord and any other public profile.**

## 6. Production gates (future; none authorized)

GainPeak 2.0 sits on top of Overload 2.0, which is itself staging-only. These are added to the D runbook's gates G1–G13 (`../o2-d-landing-integration/runbook.md` §3); they do not replace them.

| # | Gate |
|---|---|
| E-G1 | **You approve GainPeak 2.0 (and Overload 2.0) for Production**, in writing. Passing staging tests is not approval. |
| E-G2 | **Migration `9y_weight_units`** on Production in name order, `9x` → `9y` → `9z` (D runbook G10), applied by you from a runbook with a backup immediately before. On `overload-dev`, `9y` is applied after `9z` (already there); E8a's independent migration review confirms that out-of-order application is safe, since `9y` and `9z` touch different columns. It passed that review and was applied to `overload-dev` on 2026-12-17 with the §7 checks (figures equal, kilogram columns empty, constraints validated, rounding 0 mismatches). The checks, the Production settings and the rollback are in §7. |
| E-G3 | **Legal text:** OQ-E-2 decided; privacy policy and terms wording approved. |
| E-G4 | **External branding** (§5) decided, or explicitly deferred past the release. |
| E-G5 | **A new TestFlight build** carries the GainPeak icon, splash, name and permission text; the `production` channel and App Store Connect are your steps. |
| E-G6 | **Mobile API backward compatibility** for pagination (legacy shape without the params) and units (`weightLbs` unchanged, `X-Overload-Weight-Units` absent) against every installed build. |
| E-G7 | **Production demo handles:** `gainpeak_demo_*` are not held on Production (as D's G12 for `overload_demo_*`). |

No run merges into `main`, applies a Production migration, publishes to the `production` channel, builds for TestFlight or changes a Production environment variable.

## 7. Migration `9y_weight_units`: checks and rollback (E-G2)

`9y` is additive: it creates the `weight_unit` type, adds `profiles.weight_unit` (NOT NULL, default `lb`), `logged_sets.weight_kg` and `goals.target_weight_kg` (both nullable), and two CHECK constraints. It updates no row and adds no table, so row-level security is unchanged. The checks below are the A4c spec §15.1; they print counts and hashes only, never personal data. Every query in §7.1 and §7.2 only reads; run them in the Supabase SQL editor or any SQL client.

### 7.1 Before (and again after; the results must be equal)

```sql
SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || coalesce(weight_lbs::text, '-') || ':' ||
                      reps::text || ':' || coalesce(rir::text, '-'), ',' ORDER BY id)) AS md5
  FROM "logged_sets";

SELECT count(*)::int AS n, sum(target_weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || target_weight_lbs::text || ':' ||
                      target_reps::text || ':' || status::text, ',' ORDER BY id)) AS md5
  FROM "goals";

SELECT count(*)::int AS n, sum(weight_lbs)::text AS sum,
       md5(string_agg(id::text || ':' || weight_lbs::text, ',' ORDER BY id)) AS md5
  FROM "gym_exercise_baselines";

SELECT count(*)::int AS n FROM "profiles";
```

Before only: `SELECT count(*) FROM pg_type WHERE typname = 'weight_unit';` returns 0.

### 7.2 After

1. The four §7.1 results equal the "before" results.
2. Nothing is in kilograms yet, and every profile reads pounds (all three are 0):

   ```sql
   SELECT (SELECT count(*) FROM "logged_sets" WHERE weight_kg IS NOT NULL) AS sets,
          (SELECT count(*) FROM "goals" WHERE target_weight_kg IS NOT NULL) AS goals,
          (SELECT count(*) FROM "profiles" WHERE weight_unit <> 'lb') AS profiles;
   ```

3. Both constraints exist and are validated (two rows, `convalidated` true):

   ```sql
   SELECT conname, convalidated FROM pg_constraint
    WHERE conname IN ('logged_sets_weight_kg_check', 'goals_target_weight_kg_check')
    ORDER BY conname;
   ```

4. The server's rounding agrees with the app's: `round(kg / 0.45359237, 2)`, which the CHECK uses, equals the integer half-up division the shared `kgToLbs` does, for every kilogram value from 0.01 to 4,535.92. Expect `mismatches = 0` over 453,592 values:

   ```sql
   SELECT count(*) AS checked,
          count(*) FILTER (WHERE
            round(((h::numeric / 100)::numeric(6,2)) / 0.45359237, 2)
            <> floor((2 * h::numeric * 100000000 + 45359237) / (2 * 45359237)) / 100
          ) AS mismatches
     FROM generate_series(1, 453592) AS h;
   ```

5. `prisma migrate status` reports "Database schema is up to date!".

### 7.3 Production

- Name order `9x` → `9y` → `9z` (D runbook G10), with a backup taken immediately before.
- Apply in a quiet window, with `lock_timeout = '5s'`, so that a busy table makes a statement fail instead of queueing behind traffic (and holding up every query behind it). `ADD COLUMN` with a constant default and `ADD CONSTRAINT … CHECK` over an all-NULL column are brief, but each takes an exclusive lock on its table.
- A `SET lock_timeout = '5s';` typed in another session does not reach Prisma's connection. Give it to `prisma migrate deploy` through the connection string instead: append `options=-c%20lock_timeout%3D5s` to the `DIRECT_URL` query (after `?`, or `&` if the URL already has a query). E8a rehearsed this on the embedded test database: with `logged_sets` held by another transaction, `migrate deploy` stopped after 5.5 s with `P3018` / `55P03` "canceling statement due to lock timeout".
- **Prisma does not run a migration in one transaction.** In that rehearsal the statements before the blocked one (the type and `profiles.weight_unit`) stayed applied, and `9y` was recorded as failed. If this happens, **roll forward; never drop anything**:
  1. In the SQL editor, run the script in §7.5. It finishes `9y` in one transaction with `SET LOCAL lock_timeout = '5s'`, skips what already exists, and can be run again safely. If it times out, nothing in it is applied; wait and run it again.
  2. `DIRECT_URL="<overload-prod migration connection>" npx prisma migrate resolve --applied 9y_weight_units`.
  3. `npx prisma migrate status`, then `npx prisma migrate deploy` for the migrations after `9y` (`9z`).

  Rehearsed on the embedded test database: after the timeout, the script plus `resolve --applied` left `migrate status` clean, and the columns, enum labels and constraint definitions were identical to a clean deploy of `9y`.
- Run §7.1 before and §7.2 after.

### 7.4 Rollback

Roll back the code only. **Never drop the columns**: a kilogram value is the record of what the lifter typed. Old code ignores `weight_kg`. If old code edits the *weight* of a set that was typed in kilograms, it writes a new `weight_lbs` while `weight_kg` stays, so the CHECK refuses the write loudly; nothing is silently changed. A reps-only edit rewrites the same `weight_lbs` and passes.

### 7.5 Roll-forward script (only after a failed `9y`)

```sql
BEGIN;
SET LOCAL lock_timeout = '5s';
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'weight_unit') THEN
    CREATE TYPE "weight_unit" AS ENUM ('lb', 'kg');
  END IF;
END $$;
ALTER TABLE "profiles"
  ADD COLUMN IF NOT EXISTS "weight_unit" "weight_unit" NOT NULL DEFAULT 'lb';
ALTER TABLE "logged_sets" ADD COLUMN IF NOT EXISTS "weight_kg" DECIMAL(6,2);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'logged_sets_weight_kg_check') THEN
    ALTER TABLE "logged_sets" ADD CONSTRAINT "logged_sets_weight_kg_check" CHECK (
      "weight_kg" IS NULL OR (
        "weight_kg" > 0 AND "weight_kg" <= 4535.92
        AND "weight_lbs" IS NOT NULL
        AND "weight_lbs" = round("weight_kg" / 0.45359237, 2)
      )
    );
  END IF;
END $$;
ALTER TABLE "goals" ADD COLUMN IF NOT EXISTS "target_weight_kg" DECIMAL(6,2);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'goals_target_weight_kg_check') THEN
    ALTER TABLE "goals" ADD CONSTRAINT "goals_target_weight_kg_check" CHECK (
      "target_weight_kg" IS NULL OR (
        "target_weight_kg" > 0 AND "target_weight_kg" <= 4535.92
        AND "target_weight_lbs" = round("target_weight_kg" / 0.45359237, 2)
      )
    );
  END IF;
END $$;
COMMIT;
```

## 8. Weight units on iPhone and guidance (E8c-2): your device checks

E8c-2 ships the iPhone's weight units by a staging OTA on the E1 development build (no new build: the runtime is unchanged), plus the help article and the What's New entry on both clients. A run can't tap a phone, so each check below is yours. Use a staging account with some logged history in pounds (a `npm run dev:test-account` account works), Pro or the included Pro, so the calls show.

**Settings → Units**

- [ ] You → Settings: the App group reads Appearance, **Units** (value "lb"), What's New, Take a tour. Units has the scale icon.
- [ ] Units opens a list, **Pounds (lb)** and **Kilograms (kg)**, with a check on the saved one and the footer "Weights show and are typed in this unit. Your logged sets don't change." Tap Kilograms: the check moves at once, with a light selection haptic. Tap quickly back and forth: the last tap is what stays (check the web Settings too).
- [ ] With Airplane Mode on, a tap puts the check back and shows "Couldn't save your units. Try again."
- [ ] VoiceOver on Units: each row is read with its selected state.
- [ ] Under the list, **About units ?** opens the "Use kilograms or pounds" article in the help sheet.

**Workout in kilograms**

- [ ] Start or resume a workout. A barbell lift's weight box says kg; the step chip reads "± 2.5" and is spoken "Weight step, 2.5 kilograms"; its sheet title is "Barbell: 2.5 kg suggested" with 1.25, 2.5 and 5. − and + move by the step.
- [ ] Type 4535.92: it fits the box. 4535.93 is refused with "Enter a weight of 4,535.92 kg or less."
- [ ] **The untouched pre-fill (RD-E-112).** On a lift whose last set or last time was 180 lb, the box shows 81.65 kg. Log the set without touching the weight. In History (switch Units back to pounds) the set reads exactly **180 lb**, not 180.01, and no new best set appears for it.
- [ ] The Log set button is spoken "Log set 2, 100 kilograms for 8 reps"; a Pro call reads "Try 102.5 kg today (+2.5 kg)" or similar; Up next and Last time print kilograms.

**Corrections and goals**

- [ ] History → a workout with a set typed in pounds → edit that set: the field says Weight (kg), shows the converted value and, under it, **Logged as 225 lb** (the set's own value). Change only the reps and save: switch to pounds and the set still reads 225 lb. Type a new weight and save: the Logged as line is gone and the set reads back exactly in kg.
- [ ] Edit workout: weights show in kg; save with only reps changed and nothing about the weights changes.
- [ ] Goals → New goal: "Target weight (kg)"; save 100 kg × 5; the goal reads "100 kg × 5"; switch to pounds: "220.46 lb × 5", with the same percent.

**Reading surfaces**

- [ ] Today (Spotlight, the workout card's suggestions, goals), History (week and the workout archive, a workout's detail), Exercise History (records, the e1RM chart's axis and readout, sessions) and a progress card made in kilograms all print kg. VoiceOver reads chart and record values as "kilograms", never "k g".
- [ ] Change Units on the web, then bring the app to the foreground: every screen re-reads in the new unit (and the reverse).

**Older builds and guidance**

- [ ] If you still have a build older than E8c-2 installed anywhere (TestFlight 1.0.0 (5), say, against Production later), it keeps showing pounds only; nothing to check on staging unless one is at hand.
- [ ] What's New (Settings → What's New, both clients) lists **Kilograms are here**. It is not a dialog, like the other GainPeak 2.0 entries.
- [ ] Help: search "kg" or "switch to kilograms" finds **Use kilograms or pounds**; its Open Units link opens the Units screen on iPhone and the Units tiles on the web. "Why the + and − steps change by equipment" and the Progress and deload-week articles give both units.

