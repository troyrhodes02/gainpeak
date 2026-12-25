# GAIN-373 — GainPeak rebrand completion: owner runbook

What you do outside the codebase after the GAIN-373 chore (Linear **GAIN-373**, project GainPeak V1). Everything here was established on 2026-12-24 from the repository, the Vercel CLI, GitHub and DNS lookups. Supabase, Resend, ImprovMX, Stripe, Cloudflare, Expo and App Store Connect dashboards were **not** reachable from the run: anything about them is either what you reported as done or an instruction for you.

Status words: **owner-confirmed** (you reported it done, not independently checked), **verified** (checked by the run), **to do** (your action).

## 1. What is already in place

| Item | Status |
| --- | --- |
| GitHub repository renamed to `troyrhodes02/gainpeak`, description and website | verified (`gh repo view`) |
| Local `origin` points at `https://github.com/troyrhodes02/gainpeak.git` | verified |
| Vercel project renamed `gainpeak`, root `apps/web`, GitHub linkage | verified (new deployments are named `gainpeak-…`) |
| `staging.gainpeak.app` attached to the `staging` branch | verified (serves the staging deployment behind Vercel Authentication) |
| `gainpeak.app` registered at Vercel with Vercel DNS | verified; **not yet attached to the project** (it answers 404) |
| `www.overloadtraining.app` is the Production domain; the apex redirects 308 to `www` | verified |
| ImprovMX MX and SPF on `gainpeak.app` | verified (`mx1/mx2.improvmx.com`, `v=spf1 include:spf.improvmx.com`) |
| Resend DKIM (`resend._domainkey.gainpeak.app`) and the `send.gainpeak.app` return path | verified (records exist) |
| `overloadtraining.app` mail | verified: **no MX records**, so `support@overloadtraining.app` cannot receive mail |
| Supabase display names `gainpeak-dev` / `gainpeak-prod`, SMTP, redirect lists, Production templates | owner-confirmed |
| Stripe business name, website, statement descriptor | owner-confirmed |
| Linear project GainPeak V1 (`P-GAIN-2`), team key `GAIN` | verified |

Changes the run made outside the repository (both staging-only, both reversible):

1. **Vercel → `gainpeak` → Environment Variables:** added `NEXT_PUBLIC_APP_URL = https://staging.gainpeak.app`, scope **Preview, branch `staging` only**. The all-branches Preview value is unchanged. Undo: delete that one row.
2. **Vercel → `gainpeak` → Domains:** added `overload-training-git-staging-wtrhodes02-gmailcoms-projects.vercel.app` as a project domain connected to the `staging` branch. Since the rename, new deployments get `gainpeak-git-staging-…` automatically, and the old alias would have stayed on the 2026-12-17 deployment. Installed GainPeak Dev builds call the old alias (an expo-updates fingerprint input), so this keeps them on current staging without a new build. Undo: remove the domain, only after every installed dev build calls `staging.gainpeak.app`.

## 2. Staging actions (do these before acceptance testing)

### 2.1 Supabase `gainpeak-dev` email templates — blocks the email checks

**Why the old bodies kept arriving:** accounts are created already confirmed, so the verification email is sent by `signInWithOtp` and Supabase uses the **Magic Link** template, never **Confirm signup**. Editing Confirm signup changes nothing. Separately, a verification link that arrives without `type=magiclink` (for example Supabase's default `{{ .ConfirmationURL }}`) used to fall through to the "reset link expired" page, which is how a verification email ended on the password-reset screen.

Supabase → **gainpeak-dev** (check the ref is `vdxrmfadikwzodjljbdi` in the URL) → Authentication → Emails → Templates:

| Template | Subject | Body |
| --- | --- | --- |
| **Magic Link** (the verification email) | `Confirm your GainPeak email` | paste `apps/web/supabase/templates/magic-link.html` |
| **Reset Password** | `Reset your GainPeak password` | paste `apps/web/supabase/templates/recovery.html` |
| Confirm signup, Invite user, Change email address, Reauthentication | optional | never sent by GainPeak; rebrand at leisure |

Each link line must stay exactly as in the files: `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&amp;type=magiclink` and `…&amp;type=recovery`. Click **Save** on each template.

Order: none needed. The new code accepts both the new and the old destinations, and the templates are the same shape as Production's.

**Verify:** on staging, Settings → send a verification email to an inbox you control. The email should show the GainPeak body; the link should end on the verified screen. Then Forgot password → the link should end on "Choose a new password".

### 2.2 Supabase `gainpeak-dev` URL configuration — confirm

Authentication → URL Configuration:
- **Site URL:** `https://staging.gainpeak.app`
- **Redirect URLs:** `https://staging.gainpeak.app/**` and `https://overload-training-git-staging-wtrhodes02-gmailcoms-projects.vercel.app/**` (the second is what installed dev builds use for their password-reset links).

You reported updating these; confirm both entries exist. If the old alias entry is missing, a reset requested from the iPhone dev build lands on the Site URL home page instead of the reset form.

### 2.3 Optional staging conveniences

- `NEXT_PUBLIC_OVERLOAD_SUPPORT_EMAIL` is not set on Preview, so staging shows the default, now `support@gainpeak.app`. Nothing to do unless you want a different address.
- `OVERLOAD_ADMIN_USER_IDS` is not set on Preview, so the admin area answers not-found on staging. Add your `gainpeak-dev` auth user id (Preview, `staging` branch) if you want to test admin on staging. Redeploy after.
- `TURNSTILE_DISABLED` is set for **all** Preview branches; the code still refuses it on Production. Scoping it to `staging` only is tidier. Optional.

## 3. Production release gate for this change (independent of the domain cutover)

When the GAIN-373 auth change reaches `main` (in any later release), every recovery and verification email, including resets requested from installed TestFlight builds, carries `RedirectTo = https://www.overloadtraining.app/auth/confirm/recovery` or `/auth/confirm/verify`. If the `gainpeak-prod` Redirect URLs hold only an exact `…/auth/confirm` entry, Supabase silently swaps in the Site URL and the link opens the landing page.

**Before that release PR merges:** Supabase → `gainpeak-prod` → Authentication → URL Configuration → confirm `https://www.overloadtraining.app/**` is in Redirect URLs. Also confirm `support@gainpeak.app` forwards to you (ImprovMX), because the support address fallback changes with the same release. The Production templates need no change: their link lines already match.

## 4. Production cutover prerequisites (later, owner-approved; nothing here was done)

The cutover moves Production from `www.overloadtraining.app` to `gainpeak.app`. It is separate from promoting the staging work itself, but the two must be planned together, because the repository constants below ship with a Production release.

### 4.1 Before the release PR merges

1. **Vercel → `gainpeak` → Domains:** add `gainpeak.app` (Production, primary) and `www.gainpeak.app` (redirect 308 → `gainpeak.app`). Confirm `https://gainpeak.app` serves the current Production deployment.
2. **Keep `www.overloadtraining.app` serving, not redirecting.** Installed iPhone builds (TestFlight 1.0.0 (5) and earlier) call `https://www.overloadtraining.app/api/mobile/v1/*`, and the app refuses any response whose final origin differs (`apps/mobile/src/api/classify.ts`). A redirect would also strip the bearer token. Keep this domain attached as a plain Production domain until every supported build calls `gainpeak.app` and `MOBILE_MIN_APP_VERSION` has been raised past the old builds. A redirect of the website pages only (not `/api/*`) needs a Vercel redirect rule with an `/api/mobile` exception; decide that later.
3. **Supabase `gainpeak-prod` → URL Configuration:** Site URL `https://gainpeak.app`; Redirect URLs add `https://gainpeak.app/**` (you reported adding the GainPeak entries) and keep `https://www.overloadtraining.app/**` during the transition. Check whether the entries end in `/**`; the new `/auth/confirm/verify` and `/auth/confirm/recovery` destinations need it.
4. **Vercel Production variables** (redeploy after):
   - `NEXT_PUBLIC_APP_URL` = `https://gainpeak.app`
   - `OVERLOAD_REDIRECT_HOSTS` = `www.overloadtraining.app,overloadtraining.app` (lets auth links requested on the old domain keep working)
   - `NEXT_PUBLIC_OVERLOAD_SUPPORT_EMAIL` = `support@gainpeak.app` (after 4.1 step 7)
   - Remove `OVERLOAD_SIGNUP_OPEN` and `OVERLOAD_INVITE_CODE`: neither has any effect while `OVERLOAD_SIGNUP_MODE=public`. Removing them is cleanup, not required.
   - Do **not** add `NEXT_PUBLIC_SITE_URL`; nothing reads it any more.
5. **Repository constants** (a small commit in the release PR, prepared by Claude when you ask): `PUBLIC_SITE_ORIGIN` in `packages/shared/src/site/origin.ts` → `https://gainpeak.app`. It drives canonical URLs, the sitemap, robots, the social image, help share links and the privacy link inside the iPhone app. It stays on the old domain until `gainpeak.app` serves Production, so staging never links to a 404.
6. **Stripe (test mode now, live later):** webhook endpoint → `https://gainpeak.app/api/stripe/webhook` once `gainpeak.app` serves Production (keep the old endpoint until then); Customer Portal business links → `gainpeak.app`. Return URLs come from `NEXT_PUBLIC_APP_URL`. Billing stays off; no live-mode change is part of the cutover.
7. **ImprovMX:** confirm `support@gainpeak.app` (or a catch-all) forwards to you, by sending it a test message.
8. **Cloudflare Turnstile:** add `gainpeak.app` and `www.gainpeak.app` to the Production widget's hostnames, or signups on the new domain fail the bot check.
9. **App Store Connect:** privacy policy URL → `https://gainpeak.app/privacy` after step 5 ships.

### 4.2 Database

No migration is part of the rebrand. Production promotion of the staging work carries its own gates (Overload 2.0 G1–G13, phase E E-G1–E-G5, including migration `9y`); see `docs/pitches/overload-2-0/owner-test-and-release-guide.md` and the phase E runbook.

### 4.3 Rollback

- Domain: Production keeps working on `www.overloadtraining.app` throughout; detaching `gainpeak.app` restores the previous state.
- Variables: restore `NEXT_PUBLIC_APP_URL` to the old origin and redeploy.
- Auth: keep both domains in the Supabase redirect list until the cutover has been stable for a release; links already sent keep working on `/auth/confirm`.

## 5. Mobile release path

### 5.1 Identifiers that stay (do not change without an explicit decision)

| Identifier | Value | Why it stays |
| --- | --- | --- |
| iOS bundle id (Production) | `app.overloadtraining` | The App Store Connect app (`6839827459`) and every TestFlight build are bound to it. Changing it creates a new app with no testers, history or reviews. Users never see it. |
| iOS bundle id (dev) | `app.overloadtraining.dev` | Installed GainPeak Dev keeps its sign-in and settings. |
| URL schemes | `overload`, `overload-dev` | Invisible to users; changing them is a native change and breaks any saved deep links. |
| Expo project | owner `wtrhodes`, slug `overload`, id `3b322e4a-1bf6-422e-9feb-3aa859dffb46` | Updates and builds are bound to it. The Expo dashboard display name can change freely. |
| Universal links | none configured | Adding them later needs an Associated Domains capability, an AASA file on `gainpeak.app` and a new build. |

Recommendation: keep all of them for the first App Store release. The only argument for a new bundle id is a cosmetic one, and it costs the existing TestFlight app and testers.

### 5.2 What each remaining item needs

| Item | Needs |
| --- | --- |
| In-app copy, help, What's New (already GainPeak on staging) | OTA to the staging channel only (done) |
| Name under the icon, icon, splash, permission text | A new **Production** build. The dev build GainPeak Dev 0.1.0 (5) already has them |
| `STAGING_API_ORIGIN` → `https://staging.gainpeak.app` | A new development build (fingerprint input). Not needed while the old alias follows `staging` (§1, change 2) |
| `PRODUCTION_API_ORIGIN` → `https://gainpeak.app` | A new Production build **after** `gainpeak.app` serves Production (§4.1) |
| App Store Connect app name "Overload" → "GainPeak", subtitle, screenshots, privacy answers, support URL, tester group name "iOS Overload Beta" | App Store Connect only, no binary |
| Signing and provisioning | No change while the bundle ids stay |

### 5.3 Order

1. **Owner device acceptance (now):** GainPeak Dev 0.1.0 (5), staging channel, latest OTA. No new build needed.
2. **Production-compatible release:** promote the approved staging work to `main` (its own gates), with the §4 cutover planned alongside. The current Production runtime differs from build 1.0.0 (5), so the staging work cannot reach TestFlight by OTA.
3. **TestFlight:** a new Production build after step 2. Set the ASC name, What to Test and the tester group. Decide whether that build already calls `gainpeak.app` (only if the cutover is done).
4. **App Store submission (MVP 6):** store screenshots, privacy nutrition label, review notes and the reviewer account (`docs/` Apple reviewer record), support URL `https://gainpeak.app/help`, privacy URL `https://gainpeak.app/privacy`. In-app account deletion exists. There is no purchase flow in the app, and none may be added before the store billing path is decided. Current Apple requirements are yours to confirm at submission time.

## 6. Branch cleanup (done 2026-12-24, GAIN-375)

- **Settings:** "Automatically delete head branches" is **on**.
- **Rulesets:** the `main` and `staging` rulesets are still **disabled**. They are also ineffective as written: their branch conditions are empty, so enabling them as they are would protect nothing. They are left for you:
  - set each target to `refs/heads/main` / `refs/heads/staging`;
  - keep "block deletion" and "block force pushes";
  - on `main`, either drop "required approvals" to 0 or add yourself as a bypass actor. A required approval with no bypass would block your own release merges, because you cannot approve your own PR.
  - Enable them only after the GainPeak release PR has merged.
- **Deleted:**
  - 456 remote branches, each an ancestor of `main` or `staging` or the head of a merged PR whose work reached `main` or `staging`;
  - 325 local branches by the same rule.
  - Recovery list with names and tip SHAs: `~/.overload-dev/branch-cleanup-2026-12-24/`. A deleted PR head can also be restored from GitHub's PR page or `refs/pull/<n>/head`.
- **Kept, with unique or uncertain work:**
  - `release/whats-new-workout-corrections-card-trim` (open PR #460);
  - the 16 closed, unmerged stacked branches (`feat/ove-6…9`, `ove-90…103`);
  - `18-public-accounts-recovery-support`: commit `dec551a8`, custom email templates routed through `/auth/confirm`, never merged, superseded by GAIN-373's templates and `/auth/confirm/verify|recovery`;
  - `19-plans-billing-promo-codes` and `ove-112-trial-upgrade-ux`: each has one commit after its merge, and 93–96% of their added lines are on `staging`;
  - `chore/dev-scenario-seeding`: deterministic scenario seeding from 2026-10-12 that never landed. The `dev:test-account` tool covers most of its purpose;
  - `handoff/ove-97-local-progress-doc`;
  - the local-only `backup/staging-deploy-commit` (one `.env.example` line) and the stray local ref `refs/remotes/pr158`.
  - Delete any of them when you no longer want them.
- **Worktrees:**
  - the six linked worktrees under `~/Dev/` were removed; each was clean and its commits are on GitHub;
  - two ignored `apps/web/.env` copies were moved to `~/.overload-prod/quarantine-2026-12-24-worktrees/` (mode 600) rather than deleted;
  - one checkout remains.

## 7. Linear

New work goes to **GainPeak V1** (team `GAIN`). Overload V1 keeps its history; the team key change re-labelled its issues `GAIN-n` (old `OVE-n` links still resolve). GAIN-375 (2026-12-24) closed GAIN-346, GAIN-329 and GAIN-316 with the evidence below; nothing was moved.

Overload V1 had 18 issues not Done or Canceled on 2026-12-24. Suggested handling (your call):

- **Closed (Done):** GAIN-346 (A4c lb/kg, implemented in phase E8), GAIN-329 (Pitch 28 R5, released 2026-12-07), GAIN-316 (workout editing investigation, delivered as Workout Corrections & Recovery).
- **Re-check after the GainPeak redesign, then carry forward or close:** GAIN-291 (web dark-mode text contrast), GAIN-290 (iPhone light-mode chip contrast), GAIN-292 (press styles).
- **Genuine future work, move to GainPeak V1 when scheduled:** GAIN-104 (Terms page; matters for the App Store), GAIN-264 (21l friend acceptance and automatic tour decision), GAIN-20 (lock the active block's calendar), GAIN-69 (advice around a scheduled deload week), GAIN-172 (reps message), GAIN-293 (PDF import test flake), GAIN-175, GAIN-73, GAIN-314.
- **Owner decisions:** GAIN-238, GAIN-239. **Blocked on a doc amendment:** GAIN-79.

## 8. Production release and domain cutover sequence (GAIN-375)

This supersedes the ordering in §3 and §4.1 where they differ.

The release PR into `main` carries the whole staging program:
- Overload 2.0 A–D;
- GainPeak 2.0 E and F;
- GAIN-373;
- GAIN-375.

The GainPeak rename is built on the 2.0 redesign and cannot ship without it. The PR also carries the two cutover constants:
- `PUBLIC_SITE_ORIGIN` → `https://gainpeak.app`;
- `PRODUCTION_API_ORIGIN` → `https://gainpeak.app`, read only by the next Production iPhone build.

### 8.1 Already done (owner-confirmed; not repeated here)

- Supabase project renames, Redirect URL allowlists and email templates on both projects.
- Resend domain and SMTP on both projects; ImprovMX for `support@gainpeak.app`.
- Turnstile hostnames: `gainpeak.app` added, legacy kept.
- Stripe business identity.
- App Store Connect rebrand configuration.
- Staging acceptance of the rebrand.

### 8.2 Before the release PR merges, in this order

1. **Vercel → `gainpeak` → Domains:**
   - Attach `gainpeak.app` as a Production domain.
   - Attach `www.gainpeak.app` redirecting 308 to `gainpeak.app`.
   - Keep `www.overloadtraining.app` attached as a plain Production domain, **not** redirecting.
   - Keep `overloadtraining.app` → `www.overloadtraining.app` (308) as it is today.
   - Check that `https://gainpeak.app/api/mobile/v1/app-config` answers 200. It serves the current Production build until the merge, which is fine.
2. **Vercel Production variables** (the merge deployment picks them up, so no separate redeploy is needed):
   - `NEXT_PUBLIC_APP_URL=https://gainpeak.app`
   - `OVERLOAD_REDIRECT_HOSTS=www.overloadtraining.app,overloadtraining.app`
   - `NEXT_PUBLIC_OVERLOAD_SUPPORT_EMAIL=support@gainpeak.app`. Production currently tells installed apps `support@overloadtraining.app`, which cannot receive mail.
   - Set all three together. `NEXT_PUBLIC_APP_URL` also becomes the Turnstile origin in `app-config` for every installed iPhone build, so the widget must allow `gainpeak.app` (owner-confirmed).
3. **Supabase `gainpeak-prod` → URL Configuration:** Site URL `https://gainpeak.app`. Keep both `https://gainpeak.app/**` and `https://www.overloadtraining.app/**` in Redirect URLs.
4. **Gates from the 2.0 runbooks** (D runbook §3, E runbook §6):
   - E-G1 / G1: your written approval to merge.
   - G12 / E-G7: the demo-handle counts are 0 on Production.
   - OQ-D-9: the minimum-version decision. Default: expire TestFlight builds 1.0.0 (1) and (2).
   - G13: #460 is still open, so the release branch drops its two notes.
   - E-G3: the privacy wording on staging's `/privacy` is approved.
5. **Backup, then migrations in name order:** `9x_planned_added_exercises` → `9y_weight_units` → `9z_profile_visibility`.
   - Follow §9, which brings together D runbook §4 step 6, the A3b and C runbooks and E runbook §7.
   - Never merge before this step: the new code reads the new columns.
   - The old code keeps working on the migrated database: every migration is additive.
6. **Merge the release PR.** Check the deployment is Ready and serves `https://gainpeak.app`, `https://www.gainpeak.app` (308 to the apex) and `https://www.overloadtraining.app` (200, no redirect).

### 8.3 After the new deployment serves `gainpeak.app`

7. **Smoke test** (D runbook §4 steps 8–10) on `https://gainpeak.app`.
   - Also check that `https://www.overloadtraining.app/api/mobile/v1/app-config` answers 200 with `supportEmail` `support@gainpeak.app`.
   - Then open an installed TestFlight build: it still calls the legacy host.
8. **Stripe (test mode):**
   - Add the webhook endpoint `https://gainpeak.app/api/stripe/webhook` and keep the old one until billing is activated.
   - Set the Customer Portal links to `gainpeak.app`.
9. **App Store Connect:**
   - Privacy policy URL `https://gainpeak.app/privacy`.
   - Support URL `https://gainpeak.app/help`.
10. **New TestFlight build** (§5 and the GAIN-375 PR notes). It calls `https://gainpeak.app`.
11. **Release B:** the held What's New notes, once that build is in testers' hands (D runbook §4 step 13).
12. **Sync `main` into `staging`.**
    - Resolve `entries.ts` and `invitation.ts` to `main`'s versions (D runbook §4 step 14).
    - The new origin constants then reach staging, where `gainpeak.app` already serves.

### 8.4 Deferred on purpose

- **Billing activation:** Stripe live mode, `STRIPE_BILLING_ENABLED`, and the live webhook on `gainpeak.app`.
- **Legacy retirement**, only after every supported build calls `gainpeak.app` and the minimum app version is raised past the old builds:
  - optional redirect of the legacy website pages, never `/api/*` or `/auth/*`;
  - then removing `www.overloadtraining.app`, its Supabase redirect entry and its Turnstile hostname;
  - removing the `OVERLOAD_SIGNUP_OPEN` and `OVERLOAD_INVITE_CODE` Production variables (inert while signup mode is `public`);
  - removing the old staging alias after a new development build calls `staging.gainpeak.app`.

### 8.5 Rollback

Detaching `gainpeak.app` alone is **not** a rollback: the released code links canonical URLs, the sitemap, the privacy link and help share links to it.

- **Application:** Vercel → Deployments → Instant Rollback to the previous Production deployment.
  - The old code runs on the migrated database, because `9x`, `9y` and `9z` are additive.
  - Do not drop the kilogram columns (E runbook §7.4).
  - `9z` is dropped only after the code that reads it is rolled back (C runbook §4).
- **Canonical origin, if you keep the release but leave `gainpeak.app`:**
  - revert the cutover commit, so `PUBLIC_SITE_ORIGIN` goes back to `https://www.overloadtraining.app`;
  - set `NEXT_PUBLIC_APP_URL=https://www.overloadtraining.app`;
  - redeploy, because `NEXT_PUBLIC_` values are compiled in.
- **Auth:**
  - Set the Supabase Site URL back.
  - Keep both domains in Redirect URLs and keep `gainpeak.app` attached for at least an hour, the link lifetime, so links already sent still open.
  - `OVERLOAD_REDIRECT_HOSTS` can stay.
- **Legacy compatibility:** `www.overloadtraining.app` serves throughout, so installed builds 1.0.0 (5) and earlier are unaffected by any of the above.
  - Once a TestFlight build that calls `gainpeak.app` is installed, never detach `gainpeak.app`; roll back code instead.
- **iPhone:** previous TestFlight builds stay installable. Never publish a 2.0 OTA to an older runtime.

## 9. Production backup and migrations `9x` → `9y` → `9z` (GAIN-375)

This is a human step on your own machine. A run never applies it. It takes about 15 minutes, and the database is about 16 MB.

The SQL files are in `sql/`:
- `production-checks.sql` (read-only checks, A, B and C below);
- `roll-forward-9x.sql`, `roll-forward-9y.sql` and `roll-forward-9z.sql`.

### 9.1 What changes

Every change adds something. Nothing is dropped, renamed or rewritten, no table is created, and row-level security is unchanged.

| Migration | Database change | Effect on existing rows |
|---|---|---|
| `9x_planned_added_exercises` | Adds the nullable `logged_exercises.added_at`. Replaces `logged_sessions_kind_shape_check` with a looser rule: a planned workout may keep its gym. Adds `logged_exercises_added_shape_check`. Replaces the snapshot trigger function and its trigger, adding `added_at` to `UPDATE OF`. Revokes the function from `PUBLIC`, `anon` and `authenticated`. | None. Every row has `added_at` NULL, and the new CHECK accepts every row the old one did. |
| `9y_weight_units` | Adds the enum `weight_unit`, `profiles.weight_unit` (NOT NULL, default `lb`), the nullable `logged_sets.weight_kg` and `goals.target_weight_kg`, and two CHECKs. | None. Every profile reads `lb`, and both new columns are NULL. |
| `9z_profile_visibility` | Adds the enum `ProfileVisibility` and three `profiles` columns (NOT NULL, default `only_me`). | None. Every profile shows nothing to friends. |

The current Production code keeps working on the migrated database, because Prisma selects named columns. The new code needs every column, so **migrate first, then merge**.

### 9.2 Ready-state results (read-only, 2026-12-24)

The checks ran in a read-only transaction against `gainpeak-prod`. These are counts only.

- Postgres 17.11, database 16 MB. The last applied migration is `9w_privacy_defaults`, with nothing unfinished.
- None of `weight_unit`, `ProfileVisibility` or `added_at` exists yet.
- Row-level security is on for `profiles`.
- Rows: 15 profiles, 98 logged sessions (7 in progress), 562 logged exercises, 1,149 logged sets, 8 goals, 102 baselines.
- Demo handles (G12 and E-G7): 0 `overload_demo_*` and 0 `gainpeak_demo_*`, and no username starts with `overload`, `gainpeak` or `admin`.
- **Do not reuse these numbers as your "before" baseline.** Lifters keep logging, so take section A again right after the backup.

### 9.3 Rehearsal (embedded Postgres, the release branch's migrations)

1. A clean deploy of all 36 migrations passed.
2. Separately, from `9w`, each migration was forced to fail with its table locked and `lock_timeout` set:
   - `9x` failed with `P3018` / `55P03`, with nothing applied;
   - `9y` failed with `profiles.weight_unit` already applied;
   - `9z` failed with the enum already applied.
3. Each failure was recovered with its roll-forward script, `prisma migrate resolve --applied` and `migrate deploy`.
4. The recovered database matched the clean deploy exactly: 890 catalog lines covering columns, constraints, function bodies and grants, triggers, enums and row-level security. `migrate status` was clean.
5. Each script was run again on the clean deploy. All three changed nothing, so they are safe to repeat.
6. `production-checks.sql` was run before and after on the rehearsal databases.

### 9.4 Procedure

1. **Window.** Pick a quiet time. Each statement takes a brief exclusive lock on its table, and `lock_timeout` makes a busy table fail fast instead of queueing.
2. **Tools.** Install a `pg_dump` of version 17 or later:
   ```
   brew install libpq
   "$(brew --prefix libpq)/bin/pg_dump" --version
   ```
3. **Connection.** In one terminal, from the repository root on `release/gainpeak-2-0`, set the Production migration connection from your own secure store: the session pooler on port 5432, the same one used for `9u`–`9w`. Never echo it.
   ```
   read -rs PROD_DIRECT_URL; export PROD_DIRECT_URL
   case "$PROD_DIRECT_URL" in *ycxvdiklpefyhdclxyau*) echo "gainpeak-prod ref OK";; *) echo "NOT gainpeak-prod: stop";; esac
   ```
4. **Backup.**
   - Supabase dashboard → `gainpeak-prod` → Database → Backups: note the latest scheduled backup time, and whether point-in-time recovery is on.
   - Then take your own dump and check that it reads:
     ```
     mkdir -p ~/.overload-prod/backups && chmod 700 ~/.overload-prod/backups
     B=~/.overload-prod/backups/gainpeak-prod-pre-9x-$(date -u +%Y%m%dT%H%MZ).dump
     "$(brew --prefix libpq)/bin/pg_dump" "$PROD_DIRECT_URL" --format=custom --schema=public --no-owner --no-privileges --file "$B"
     chmod 600 "$B"; ls -l "$B"
     "$(brew --prefix libpq)/bin/pg_restore" --list "$B" | grep -c "TABLE DATA"
     ```
   - Note the time. The data count should be one per public table, including `_prisma_migrations`.
5. **Before checks.** In the Supabase SQL editor, run `production-checks.sql` sections A and B, and save the results.
   - B must show 0, 0, 0, then `9w_privacy_defaults`, then 0 unfinished.
6. **Status, then apply.** Add the lock timeout to the connection: use `?` if the URL has no query string, otherwise `&`.
   ```
   cd apps/web
   export DIRECT_URL="${PROD_DIRECT_URL}?options=-c%20lock_timeout%3D5s"
   npx prisma migrate status    # expect 3 pending: 9x, 9y, 9z
   npx prisma migrate deploy    # expect "All migrations have been successfully applied."
   npx prisma migrate status    # expect "Database schema is up to date!"
   unset DIRECT_URL PROD_DIRECT_URL
   ```
   - An explicitly exported `DIRECT_URL` takes precedence over any `apps/web/.env`.
7. **After checks.** Run sections A and C. Expected:
   - A equals the "before" results;
   - C1: three rows, all `finished`, 0 unfinished;
   - C2: `added_at` is nullable `timestamp with time zone`, with 0 rows set. Both constraints are validated, and the kind CHECK no longer has `gym_id IS NULL` on the planned branch. The trigger lists `added_at` in `UPDATE OF`, and both privileges are `false`;
   - C3: 0, 0, 0, and two validated constraints;
   - C4: one row `only_me | only_me | only_me | <profiles>`;
   - C5: no rows.
   - Optionally, also run E runbook §7.2 step 4, the rounding check. Expect 0 mismatches.
8. **The current site still works.** Before merging, check that `https://gainpeak.app/api/mobile/v1/app-config` answers 200, and that you can sign in on the web and open Today.
9. Continue with §8.2 step 6: merge the release PR.

### 9.5 If a migration stops partway

Prisma does not run a migration as one transaction. A lock timeout or a dropped connection can leave a migration recorded as failed, with some of its statements applied.

**Roll forward. Never drop anything, and never run `migrate reset`.**

1. Run `npx prisma migrate status` to see which migration failed.
2. In the SQL editor, run that migration's `sql/roll-forward-9?.sql`. It finishes the migration in one transaction with `SET LOCAL lock_timeout = '5s'` and skips whatever already exists. If it times out, nothing in it was applied: wait and run it again.
3. Mark the migration applied, with `DIRECT_URL` set again as in §9.4 step 6:
   ```
   npx prisma migrate resolve --applied <9x_planned_added_exercises|9y_weight_units|9z_profile_visibility>
   ```
4. Run `npx prisma migrate deploy` for the migrations after it. Then run `migrate status`, followed by section C.

The current Production code works at every intermediate state, so there is no rush. Do not merge until C passes.

### 9.6 Recovery

- **Before the merge.** Leave the migrated schema in place. It is additive, and the current code ignores it.
- **After the merge, if the release is withdrawn.** Vercel → `gainpeak` → Deployments → promote the previous Production deployment (Instant Rollback). Keep the schema:
  - **`9x` and `9y`: never drop.** `added_at` and the kilogram columns record what lifters did. The old code accepts every row the new code writes, with one exception: it can't change the weight of a set typed in kilograms. The CHECK refuses that write loudly; it changes nothing silently.
  - **`9z`:** the C runbook §4 drop script exists. It deletes lifters' privacy choices and no training data, and only applies after the code rollback. Leaving the columns is the default.
  - Then follow §8.5 for domains and auth.
- **If data looks wrong** (not expected; nothing rewrites rows):
  - Do **not** restore the dump over Production. Every workout logged after the backup would be lost.
  - Restore the dump into a scratch database (a new Supabase project or a local Postgres 17) with `pg_restore --no-owner --dbname <scratch> "$B"`. Compare it with section A, then repair the specific rows.
  - A full restore (the dashboard backup or point-in-time recovery) is a last resort, and only with the rows logged since the backup accounted for.
