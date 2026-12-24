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

## 6. Branch cleanup (nothing was deleted)

497 remote branches on 2026-12-24: `main`, `staging`, 1 open-PR head (#460), 476 merged-PR heads (409 squash-merged), 16 closed-unmerged stacked ticket branches whose work landed through their pitch branch, 2 branches with no PR.

Recommended, in this order, after your approval:
1. GitHub → Settings → General → **Automatically delete head branches** on.
2. Turn on the two existing rulesets for `main` and `staging` (both are currently **disabled**, and neither branch is protected): block deletion and force-push.
3. Save the list of branch names and tip SHAs, then delete the merged-PR heads in batches, except #460's head.
4. Delete the 16 closed stacked heads and `handoff/ove-97-local-progress-doc`.
5. Look before deleting: `chore/dev-scenario-seeding` (2026-10-12, scenario seeding that never landed; probably superseded by `dev:test-account`) and `18-public-accounts-recovery-support` commit `dec551a8` (custom Supabase email templates never merged; superseded by `apps/web/supabase/templates/`).

## 7. Linear

New work goes to **GainPeak V1** (team `GAIN`). Overload V1 keeps its history; the team key change re-labelled its issues `GAIN-n` (old `OVE-n` links still resolve). The run moved and closed nothing.

Overload V1 had 18 issues not Done or Canceled on 2026-12-24. Suggested handling (your call):

- **Probably finished, close after a glance:** GAIN-346 (A4c lb/kg, implemented in phase E8), GAIN-329 (Pitch 28 R5, released 2026-12-07), GAIN-316 (workout editing investigation, delivered as Workout Corrections & Recovery).
- **Re-check after the GainPeak redesign, then carry forward or close:** GAIN-291 (web dark-mode text contrast), GAIN-290 (iPhone light-mode chip contrast), GAIN-292 (press styles).
- **Genuine future work, move to GainPeak V1 when scheduled:** GAIN-104 (Terms page; matters for the App Store), GAIN-264 (21l friend acceptance and automatic tour decision), GAIN-20 (lock the active block's calendar), GAIN-69 (advice around a scheduled deload week), GAIN-172 (reps message), GAIN-293 (PDF import test flake), GAIN-175, GAIN-73, GAIN-314.
- **Owner decisions:** GAIN-238, GAIN-239. **Blocked on a doc amendment:** GAIN-79.
