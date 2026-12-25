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
| E9 | Real screenshots and the OG image from staging (#544, staging OTA 98b9cff7 with the week-strip ring), then E9b: regression, entitlement verification (§9), the pagination inventory and this closeout | The OTA is already on staging (reopen the app twice) |

Your root files (`gainpeak-symbol-master.svg`, the three `photo-*-master.jpg`, `photo-licences.md`, `overload-round3-handoff/`) stay untracked and untouched. The committed copies in `docs/` are the permanent record (RD-E-5).

## 2. Install the new staging development build (after E1)

The app icon, splash, display name ("GainPeak Dev") and the photo permission text are compiled into the app. E1 also bundles Geist Light (300) for the greeting and changes the splash colours, so the runtime fingerprint moves. Older development builds stay on their last compatible OTA and won't show phase E.

1. When the E1 PR says the staging development build is ready, open its EAS link on your iPhone and install it. It replaces "Overload Dev" (same bundle ID `app.overloadtraining.dev`, so sign-in and settings carry over).
2. Check on the Home Screen: the GainPeak Dev name, the charcoal icon with the blue Twin Peak, and the dark and tinted variants (long-press the Home Screen → Edit → Customize → Dark, then Tinted).
3. Open the app in light and dark: the splash is the symbol on off-white / charcoal.
4. You → Settings → Diagnostics: confirm the staging API origin and the runtime that the E1 PR names.
5. Later OTAs (E2 onward) target this runtime. If a PR says "published to staging", reopen the app twice to pick it up.

Nothing here touches TestFlight, the `production` channel or App Store Connect.

## 3. Owner acceptance pass (GainPeak 2.0 on staging)

Only what phase E changed. Everything the earlier Overload 2.0 acceptance round passed is covered by the regression run (§9 records it) and is not repeated here. Tick each box; anything that fails is a staging fix, not a Production question.

**Where and as whom**

| Use | Where | Account |
|---|---|---|
| Your normal check | Web: `https://staging.gainpeak.app`. iPhone: **GainPeak Dev** | Your own staging account (comp: "Pro — complimentary") |
| A long history, pages and kg | Same | `o2-e-demo@example.com` (`gainpeak_demo_sam`; 32 workouts, used for the landing captures). Password: `~/.overload-dev/accounts/o2-e-demo@example.com.txt` |
| Genuine Free and the trial (web) | The `o2-e9-closeout` branch preview, which has no included-Pro period: `https://overload-training-git-o2-e-0e96b2-wtrhodes02-gmailcoms-projects.vercel.app` (open it while signed in to Vercel) | `e9b-free@example.com` (Free, set to **kg**, today's Upper A started with no sets) and `e9b-trial@example.com` (a 9-day trial from 2026-12-17). Passwords in `~/.overload-dev/accounts/` |

On staging every account without Pro of its own reads "Pro — included for everyone" (the OVE-266 period is switched on for the `staging` branch only); that is expected and is not changed by this program.

**Before you start (iPhone)**

- [ ] **GainPeak Dev 0.1.0 (5)** (EAS build `9f45f73f`, runtime `7ab2a82b`) is installed, per §2. If it isn't, install it first: older builds can't take phase E.
- [ ] Open the app twice so it takes the latest staging OTA, **98b9cff7** (staging `18aa74b5`). You → Settings → Diagnostics shows runtime `7ab2a82b…` and the staging API origin.

**Brand (both)**

- [ ] Home Screen: the name **GainPeak Dev**, the charcoal icon with the blue Twin Peak, and its dark and tinted variants. The splash in light and dark.
- [ ] Web: favicon, tab icon, Add to Home Screen icon, sign-in and the sidebar lockup. Paste the staging URL into a chat that previews links: the social image is the GainPeak lockup beside a Today screenshot.
- [ ] A progress card made on each client carries the GainPeak mark and wordmark.
- [ ] Nowhere you look says "Overload", except "GainPeak (formerly Overload)" in the legal pages, the support address and the older What's New entries (RD-E-50, RD-E-128).

**Today and the workout (Balanced boards, `docs/design/round3/shots/`)**

- [ ] Today against `r3a-today-*` in light and dark: greeting, block card (the today pill is solid blue, no glow), workout card, Spotlight, goals. The rest-day, invitation and in-progress states are still there.
- [ ] The week strip: tap a day that isn't today. It gets a clear ring on both clients (the E9 polish, RD-E-122); today itself stays a plain filled pill.
- [ ] The workout against `r3a-workout-*` and `r3a-workoutKb-*` **on the iPhone with the keyboard up** (not seen on any device by a run): the weight and reps numerals are centred and the same size, nothing jumps when a box gets focus, a long value (e.g. 1,234.5) steps the size down and fits.
- [ ] Upcoming sets never say "Next". Up next, All exercises, Add exercise, swipe between exercises, Log set and Finish work as you accepted them.
- [ ] Larger text (Settings → Accessibility → Larger Text) and Reduce Motion on the workout.

**The rest of the app (both)**

- [ ] History, Plan and the builder, Goals, You, Friends, Settings, Help, an exercise's page, a workout summary and Plan & access look Balanced and behave as before, including the web at desktop width. On iPhone, the screens with taps no run could make: a calendar day, a point on the trend chart, the builder's sheets and pickers.
- [ ] Reduce Transparency (the tab bar turns solid) and Increase Contrast on iPhone; light, dark and system on both.
- [ ] Contrast shades (OQ-E-3): the filled blue buttons, the light-mode link and record blue, and the light-mode green text read well to you.

**Pages and You (as `gainpeak_demo_sam`)**

- [ ] History → Workouts → All workouts: numbered pages of 10; Year and Month filters (a filter goes back to page 1; an empty month says which filter is on). Open a workout from page 2, go back: you are on page 2 with the same filters (web Back and the iPhone back swipe).
- [ ] The week view moves one week at a time (Earlier week, Later week, Back to this week).
- [ ] An exercise's page: sessions in pages of 10; another gym's scope starts on page 1.
- [ ] Plan library, Goals → History, Friends (and its search), Shared with me / by me, Shared links, Blocked accounts: pagers appear only past one page.
- [ ] iPhone pager: a light haptic on a page change, VoiceOver says the new page, and at the largest text sizes the numbers collapse to "2 of 7".
- [ ] You: three blocks then **View all blocks** (opens the Plan library), four workouts then **View workout history** (opens All workouts), and the stat reads "Goals" on one line.

**Tours (iPhone mostly; the web was tested in a browser by E6)**

- [ ] From Help, start Plan your week: Help stays underneath, and Done brings you back to Help. No "Take a quick tour" intro for a tour you picked by name.
- [ ] From an article, start Share with a friend: it leaves Help for You, and Skip tour brings you back to the article.
- [ ] Settings → Take a tour → any tour → Skip: you are back on Help with Settings under it.
- [ ] With VoiceOver on, the two-finger scrub ends a tour and returns to Help; with Reduce Motion on, the screens it reopens appear without sliding.

**Landing (web)**

- [ ] The three photo bands at phone and desktop widths, in light and dark: the text over them is readable, and the crops keep the subject.
- [ ] **Effort photo lettering (RD-E-89):** the faint generated pseudo-lettering on the lifter's belt and the nearest plate is acceptable as it is. It is not retouched without your approval; for a clean version, supply a corrected master under the same name.
- [ ] If the bands look soft on a large display, that is OQ-E-1 (§4).

**Weight units**

- [ ] On the web: Settings → Units → Kilograms; a set typed in kg reads back exactly; History, records, goals and a progress card follow; switch back and nothing logged has changed.
- [ ] On iPhone: every check in **§8** (Settings → Units, the workout in kg, the untouched pre-fill RD-E-112, corrections and goals, the reading surfaces, guidance).

**Entitlements (results of the runs in §9)**

- [ ] Your account reads **"Pro — complimentary"** on web Plan & Billing and on iPhone Plan & access (the shipped label, lower-case c: RD-E-130).
- [ ] On the branch preview as `e9b-free@example.com`: Plan & Billing says Free; Today shows one quiet Pro note and no call; an exercise page shows "Part of Pro" where the calls and e1RM would be. Do **not** press Monthly or Annual: they start a test-mode Stripe Checkout.
- [ ] On iPhone, Plan & access has no price, purchase button or link. (A genuine Free account can't be shown on the phone: GainPeak Dev talks only to staging, where the period makes it Pro. See §9.)

**What's New and Help**

- [ ] Settings → What's New lists "Find any workout, and tidier long lists", "Kilograms are here" and "GainPeak 2.0: a new name and a new look". None opens a dialog.

## 4. Owner decisions (none blocks staging)

| # | Decision | Default until you decide | Status at closeout |
|---|---|---|---|
| OQ-E-1 | **Photo resolution.** The masters are 1672 × 941, not the 3840 × 2160 the brief asked for. If the bands look soft on a large display, supply higher-resolution originals under the same names in `docs/rebrand/gainpeak/source/` and a run reruns `npm run brand:photos` (`scripts/brand/derive-photos.mjs`). | Ship at source resolution, never upscaled (RD-E-30) | Open; shipped at 1672 × 941 |
| OQ-E-2 | **Legal identity.** The privacy policy and terms will name the service "GainPeak (formerly Overload)" at first mention, with their dates unchanged. Before Production, decide the legal name, the effective date and the support address. | Dates and support address unchanged (RD-E-50) | Open; **Production gate E-G3** |
| OQ-E-3 | **Contrast shades.** Text-bearing blue `#2563EB` (buttons, today) and, after E0's check (design.md §4.5), light-mode link blue `#1D4ED8` and light-mode green text `#166534`. All are shades of the approved blue and green families, chosen so text passes 4.5:1. Confirm them in the acceptance pass. | Use them | Open; check in §3 |
| OQ-E-4 | **External branding** (§5). | Deferred | Deferred; **Production gate E-G4** |
| OQ-E-5 | **Rep records cap.** Rep records stay capped at 6, so their pager never shows. | Cap 6 | Resolved by default; raise it only if you want more |
| OQ-E-6 | **Archive index.** A composite index on `logged_sessions (user_id, performed_on DESC, id DESC)` only if accounts grow far larger. | No index | Resolved by default (624 workouts read any page in six bounded queries) |
| OQ-E-7 | **Three pickers read whole lists** (the friend picker, Between you, the send picker's own blocks). | Kept unpaged | Resolved by default; see the pagination inventory |

## 5. Deferred external branding (not done by any run)

Each needs your separate authorization; none is part of phase E:

- **Domain:** superseded 2026-12-24 (GAIN-373): the owner registered `gainpeak.app` (Production, cutover pending) and `staging.gainpeak.app` (staging, live). `overloadtraining.app` stays live through the cutover.
- **Support email:** superseded 2026-12-24 (GAIN-373): `support@gainpeak.app` (ImprovMX forwarding; `overloadtraining.app` has no mail records).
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


## 9. Regression and entitlement verification (E9b, 2026-12-17)

Run by E9b on `staging` at `18aa74b5` (E0–E9 part 1 merged), before any closeout change. Nothing here touched Production, a Vercel environment variable, the free-Pro period switch, Stripe or a billing row, and no checkout was started.

### 9.1 Automated regression

| Command | Result |
|---|---|
| `npm run lint` | Pass: 0 errors, 2 warnings (an unused `_last` in `apps/web/src/lib/logging/history-week.ts`; an unused `eslint-disable` in `packages/shared/src/social/validate.ts`) |
| `npm run typecheck` | Pass (mobile, web, shared) |
| `npm test` (root) | Pass: mobile 105 suites / 1,855 tests; web 293 suites / 5,676 tests; workspace boundaries 23 / 23 |
| `npm run test:integration` (full, embedded Postgres) | Pass: 157 suites / 2,695 tests (618 s) |
| `npm run brand:derive -- --check` | Pass: 13 derived assets match the master (ink 818 × 456 at 112, 282) |
| `npm run brand:photos -- --check` | Pass: 6 band images (3 wide 1672 × 941, 3 tall 627 × 941) |
| `npx expo-updates fingerprint:generate --platform ios` (`apps/mobile`) | `7ab2a82b4e5b3336fe41d52c090d0fccb3a4c016`, the runtime of GainPeak Dev 0.1.0 (5): no new build needed |
| Main e2e suite (`apps/web/e2e`, minus `accounts/` and `visual/`), pointed at the `o2-e9-closeout` branch preview instead of a local build | 38 passed, 1 failed: "signup is closed unless the signup switch is on", which assumes the local e2e server's closed signup; the preview runs with signup open, as staging does. Environmental, not a regression |
| Visual suite (`apps/web/e2e/visual`: design-system gallery, public help, keyboard, public pages) against the branch preview, with the committed baselines | 136 tests: 73 passed, 63 skipped by design (width- and scheme-specific), 0 failed |

Not runnable here: the accounts e2e suite (`playwright.accounts.config.ts`) needs the local Supabase stack, and Docker isn't installed; the local-build configurations of the main and visual suites (`next build` is not run on this machine, so both ran against the preview instead). No iPhone simulator or device check was run (§3 lists them for you).

### 9.2 Entitlements

Two deployments of the same code: **staging** (the free-Pro period, OVE-266, is set for the `staging` branch only; `vercel env ls` shows the variable's scope, its value was not read) and the **`o2-e9-closeout` branch preview** (no period: genuine Free, as Production with the period off). Three disposable overload-dev accounts, made with `npm run dev:test-account`: `e9b-free@example.com` (profile `free`), `e9b-comp@example.com` (profile `standard`, comp Pro) and `e9b-trial@example.com` (profile `standard`, then `--access trial --trial-days 9`). "Web" is a signed-in browser reading Plan & Billing, Today, History and an exercise page; "API" is `/api/mobile/v1` read with the account's own token, each endpoint once without and once with `X-Overload-Weight-Units: 1`.

| Case | Result | How verified |
|---|---|---|
| Genuine Free, web | Plan & Billing: **Free**. Today: one quiet Pro note ("Progress, hold, and deload calls, with the weight to try, are part of Pro. Explore Pro") and the Spotlight's locked line; no call, no weight to try. Exercise page: "Calls are part of Pro.", "Part of Pro" in place of e1RM; the sets, best set and reps trend are shown | Live, branch preview. Tests: `billing-gating.int`, `gate.test`, `progression-gate-guards.test`, `spotlight-web.test`, `history-layered-ui.test` |
| Genuine Free, API without the header | `/me/plan` → `free`, "Free". `/today`, `/history/exercises`, `/exercises/{id}/history` (legacy and `?sessionsPage=1`): `locked: progression_insights`; `recommendation`, `call`, `sparkline`, the Spotlight `value`/`change`, the e1RM and weight trends and `bestE1rm` are null or absent; `calls` is absent. Free data (sets, best set, reps trend) is present | Live, branch preview. Tests: `isolation/mobile-api.int`, `billing-gating.int` |
| Genuine Free, API with the header, in kg | The same withholding. The account was switched to kg (`PUT /me/weight-unit`) and today's workout started: `GET /workouts/{id}` keeps every call null with `locked`; its only per-unit fields are Free values (`suggestedWeight` is last time's 180 lb / 81.65 kg, the twin of `suggestedWeightLbs`, not the Pro "Try 185 lb") | Live, branch preview. Tests: `weight-units-reads.int` "gating: a Free account never receives a Pro number in either unit", `history-workout-archive.int` "a Free account's paged read still withholds every Pro value" |
| New E5 and E8 endpoints, Free | `/history/workouts`, `/goals/history`, `/mesocycles?page=`, `/friends`, `/blocks`, `/shares`, `/invitations`, `/me/profile-recent`, `/me/profile-summary`: 200, Free data only (no Pro field, no `locked`), with and without the header. `PUT /me/weight-unit`: 200 (units are Free) | Live, branch preview and staging. Tests: `pagination-collections.int`, `history-workout-archive.int`, `weight-units-reads.int` |
| Complimentary Pro | Web Plan & Billing: **"Pro — complimentary"**, "You have complimentary Pro. There's nothing to pay or cancel.", no subscribe buttons. API `/me/plan`: `comp`, "Pro — complimentary", on staging **and** the preview (the period never replaces comp). Pro calls served | Live, both deployments. Tests: `free-pro-period.test` ("an expiring comp: comp while it lasts, included after it ends …"), `entitlement-copy.test`, `entitlements.test` |
| Staging's included Pro (OVE-266) | A Free and a trial account read `included`, **"Pro — included for everyone"**, and receive Pro calls (the kg Free account: "Try 84 kg today (+2.5 kg)"). Plan & Billing shows no Monthly or Annual button: checkout is off while the period is on | Live, staging, read only. Tests: `free-pro-period.test`, `free-pro-period.int`, `marketing-pages.test` "free-Pro period" |
| Trial | Preview: **"Pro — trial · 9 days left"**, Pro calls. Staging: the period shows `included` instead, and the trial underneath is kept (it returns when the period ends) | Live, both. Tests: `trial-on-signup.int`, `trial-upgrade.int`, `trial-notice.test`, `entitlements.test` |
| Paid subscription (mirror) | Active and trialing are Pro; cancel-at-period-end is Pro until the period end, then Free even if the webhook is late; past due is Pro only within grace; canceled, unpaid and incomplete are Free. Webhooks are verified and idempotent (a replay changes nothing); the page-load sync re-reads only the account's own subscription | **Tests only**, no Stripe call: `entitlements.test`, `billing-webhook.int`, `stripe-webhook-route.test`, `billing-duplicate-subscription.int`, `billing-screen.int`, `account-deletion-billing.int`, `admin-billing.int` |
| Web checkout off staging | On the preview, a Free or trial account's Plan & Billing offers "Monthly — $4.99/mo" and "Annual — $39.99/yr" (test-mode Stripe). **Not pressed** | Live, read only. Tests: `billing-checkout.test`, `free-pro-period.test` "startCheckout refuses … while on" |
| iPhone: no purchase flow | `/me/plan` carries no price, checkout or subscribe words for any account. The app has no Stripe, checkout or billing link (its only outward links are the privacy policy, web signup, help links and the support email). Every Pro note on the phone has no link | Code read (`apps/mobile/src`). Tests: `account-settings.test` "no purchase path" (normal and free-Pro period), `iphone-words.test`, `spotlight.test`, `today-calls.test`, `insights.test`, `summary.test`, `fail-closed.test`, `invitation.test` |
| iPhone: genuine Free on a device | **Unverified.** GainPeak Dev's API origin is fixed at build time to staging, where the period makes every Free account Pro, so a genuine Free account can't be shown on the phone without a different build or the owner's Metro session. The API answers it would receive are the "Genuine Free, API" rows above, and the native Free rendering is covered by the jest tests in the previous row | — |

The three `e9b-*` accounts stay on overload-dev for §3. `e9b-free` is now set to kg and has today's (2026-12-17) Upper A started with no sets.

## 10. Production promotion notes (for later; nothing here is authorized)

No run in this program touches Production. When you approve GainPeak 2.0 (gate E-G1, together with Overload 2.0's own gates in the D runbook §3), the promotion follows `docs/pipeline/production-promotion-prompt.md`, with these specifics:

1. **Web and API before native.** Release the web app and the mobile API first, then the iPhone build. Every API change in phase E is additive: paging parameters fall back to the legacy shape without them (E-G6), and units appear only with `X-Overload-Weight-Units: 1`, which no installed TestFlight build sends. Run the backward-compatibility check against every build in the wild before merging.
2. **Migrations in name order, `9x` → `9y` → `9z`,** each applied by you from its runbook with a backup taken immediately before (D runbook G10, E-G2). For `9y`, use §7: run §7.1 before, give Prisma the 5-second lock timeout through `DIRECT_URL` (`options=-c%20lock_timeout%3D5s`), apply in a quiet window, run §7.1 and §7.2 after, and if it stops partway, roll forward with §7.5 and `prisma migrate resolve --applied 9y_weight_units`. Never drop the kilogram columns on a rollback (§7.4).
3. **The native build.** A new TestFlight build is required for the GainPeak icon, splash, name and permission text (E-G5); the `production` channel, EAS Production and App Store Connect are your steps.
4. **External branding stays deferred** (OQ-E-4, §5): the domain, support address, Supabase Auth email templates and sender name, Stripe product and descriptor, App Store Connect listing and the Expo project name keep "Overload" until you decide them (E-G4). The legal wording needs OQ-E-2 decided first (E-G3).
5. **Re-date the provisional What's New entries** ("Find any workout, and tidier long lists", "Kilograms are here", "GainPeak 2.0: a new name and a new look", and the other Overload 2.0 entries marked PROVISIONAL), with their ids, to the day they reach Production.
6. **Demo handles:** confirm `gainpeak_demo_*` are not held on Production (E-G7).
7. The included-Pro period, Stripe mode and `STRIPE_BILLING_ENABLED` on Production are separate owner decisions (OVE-266 runbook, payments go-live checklist); nothing in GainPeak 2.0 changes them.
