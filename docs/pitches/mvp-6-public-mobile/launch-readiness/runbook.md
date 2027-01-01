# Launch readiness — owner runbook

What you do outside the codebase. Nothing in this file has been done to Production. No credential appears here.

**On staging (2026-12-30 to 2026-12-31):**

| PR | Commit | Contents |
|---|---|---|
| #554 | `889913da` | GAIN-381: root Expo config guard; guarded Production iOS submit |
| #555 | `04e32c1e` | Plan, final Terms text, migration proposal (docs) |
| #556 | `c68aee06` | Web and API: eligibility, reports and moderation, Terms, Privacy, safety line, migrations a0/a1, reviewer demo-history tool |
| #557 | `b8152e8c` | iPhone: account check, sign-up age check, Report, safety line, R-8 manifest |
| #558, #559 | `10e1786e`, `0f4b8c40` | Runbook, release notes, App Privacy and App Review reconciled |
| #560 | `ca2f8c8e` | App Store screenshot package tooling |
| #561 | `54352fe6` | GAIN-385: FormScreen insets (Profile Save, every account form); iPhone only |
| #562 | `264c1472` | Final App Privacy answers, listing wording, App Review notes |
| #563 | `d8e9c686` | Privacy Policy corrections; iOS manifest collected data types |
| #565 | `a3f583be` | Report on a person's profile at every web width (found in acceptance) |
| #564 | open, **not merged** | Under-13 operator deletion and migration a2. It waits for your approval of the CLAUDE.md amendment (§3). |

**gainpeak-dev** has migrations `a0_account_eligibility` and `a1_content_reports`. Production has neither. `a2` is applied nowhere.

---

## 1. Staging acceptance checklist (new functionality only)

Use `https://staging.gainpeak.app`. For the gate checks, set `OVERLOAD_ELIGIBILITY_ENFORCEMENT=all` on the **Preview (staging)** environment in Vercel, then redeploy staging. Remove it afterwards, or leave it `current` to match the Production plan. Every existing account on gainpeak-dev starts as "undetermined".

**Web:**
1. **Sign up** with a new address.
   - Date of birth is three empty fields.
   - Typing a 13 to 17 year-old's date shows the guardian line.
   - Both checkboxes are required.
   - An under-13 date refuses with "GainPeak is for people 13 and older." and creates no account.
2. **Existing account**, with enforcement `all`:
   - sign-in lands on **Before you continue**, and the links (Help, Download your data, Delete account, Sign out) work;
   - submitting an adult date returns to Today;
   - on the next sign-in the gate doesn't return.
3. **Under 13** (use a throwaway account; an under-13 date on the gate records it):
   - you land on **This account isn't available**;
   - Delete your account works (try this on a second throwaway account);
   - the account appears under **Admin → Reports → Accounts under 13**, and **Clear age check** returns it to the gate.
4. **Report:**
   - **On a person:** open another account's profile → `…` → **Report**, choose a reason, send. "Thanks. We'll review it." appears, with **Block @username**.
   - **On an invitation:** on a received invitation, use **Report @username**.
   - **On a share link:** opening someone else's link shows **Report this** at the bottom.
   - **Admin → Reports:**
     - the report is listed, with the reported words (no training values);
     - Uphold or Dismiss each need a note;
     - Clear display name, Clear bio, Revoke link and Withdraw invitation each work once and write an audit entry.
5. **Block and suspension on links:** block the owner of a share link, or suspend them in Admin, and their link reads as unavailable to you.
6. **Filter:** a disallowed word in a display name, bio, username or shared workout name is refused with a plain message.
7. **Terms and Privacy:**
   - `/terms` shows "Last updated" and a contents list;
   - links are in the footer, Settings (Terms of Service row), sign-up, the gate, and the Privacy Policy;
   - `/privacy` has the new Reports section, the age check in Account information, ImprovMX, the App Store, and the Children section.
8. **Safety line:** shown once under the calls on Exercise history → Next time, under the workout summary's Next time list, and in the call help sheet. It is never on set rows. Learn more opens How progress, hold and deload work.
9. **What's New** lists "Terms of Service and a quick age check" and "Report a profile or something shared with you".

**iPhone:** these need a dev build or OTA with #557. No OTA has been published; publishing one is your call.

10. **Create account** shows the date fields, the guardian switch for 13 to 17, and the Terms and Privacy switches with Read links. An under-13 date shows one card.
11. **Account check** (enforcement `all` or `current`):
    - the app opens the account check;
    - Export your data and Delete account work from it;
    - Continue opens the app.
12. **Report:**
    - on a person, `···` → **Report @username** opens the report sheet;
    - an invitation has **Report @username**;
    - a link someone else made has **Report this**.
13. **Safety line** shows in the call help sheet, Exercise history and the summary. **Settings** shows Terms of Service.

### 1.1 Results (run 2026-12-31 by Claude Code)

- **Setup.**
  - Staging was at `d8e9c686`, then `a3f583be`, with `OVERLOAD_ELIGIBILITY_ENFORCEMENT=all` and a disposable admin on the Preview (staging) allowlist. **Both have been removed and staging redeployed.** The disposable admin now gets 404 on `/admin`.
  - Accounts were disposable `lr-*-1231@example.com` accounts on gainpeak-dev only. The owner's account, the QA fixture and the Production reviewer account were not used.
- **Evidence:** `~/Dev/gainpeak-qa-evidence/launch-readiness-1231/` (`web/`, `iphone/` for the iPhone 18 Pro simulator, `iphone-se/` for the iPhone SE 3rd generation simulator).

| # | Check | Result |
|---|---|---|
| 1 | Web sign-up: empty date fields, guardian line only for 13 to 17, both checkboxes required, under 13 refused with no account created | Pass. Adult and 15-year-old accounts were stored as `adult` and `minor` (guardian recorded), each with terms and privacy `2026-12-31` accepted via `web` |
| 2 | Gate for existing accounts: lands on Before you continue; Help, Download your data (JSON attachment), Delete account and Sign out work; other app pages redirect to the gate; an adult date returns to Today; no gate at the next sign-in | Pass (4 accounts) |
| 3 | Under 13 via the gate: This account isn't available; app pages redirect there; export works; Sign out works; self-delete removes the auth user, profile and rows; listed under Accounts under 13; Clear age check returns the account to the gate and is audited | Pass |
| 4 | Report on a profile, an invitation and a share link; Admin queue with reported words only; Clear bio, Uphold and Dismiss with notes; audit entries | Pass. **One defect found and fixed:** from 1024 px a friend's or requested person's profile had no Report. Fixed in #565 and verified on staging |
| 5 | Block, then suspension: the share link reads "This link isn't valid" to the blocker, and to everyone while the owner is suspended; it reopens on reactivation; a suspended owner lands on `/suspended` | Pass |
| 6 | Filter: disallowed display name and bio refused with "That includes words GainPeak doesn't allow." | Pass (display name and bio; username and workout names were not exercised) |
| 7 | Terms and Privacy: `/terms` "Last updated December 31, 2026"; links in the footer, Settings, sign-up and the gate | Pass |
| 8 | Safety line on the summary and Exercise history, light and dark, 390 and 1280 px | Pass |
| 9 | What's New lists both entries | Pass |
| 10 | iPhone Create account: date fields, guardian switch required for 13 to 17, under 13 shows one card and creates no account; an iOS sign-up stored `minor`, guardian, and both acceptances via `ios` | Pass |
| 11 | iPhone Account check (an existing undetermined account opened on it); Sign out; under 13 leads to the unavailable screen, then Export (share sheet with JSON) and Delete, which removed everything | Pass. Contact support is hidden on staging only, because Preview has no support email; Production app-config serves `support@gainpeak.app` |
| 12 | iPhone Report on a person (`···` → Report, reasons, note, Send, thanks with Block) | Pass. Invitation and share-link Report on iPhone were not exercised |
| 13 | iPhone safety line on Exercise history (light and dark); Settings shows Terms of Service | Pass. The iPhone Terms links open `https://gainpeak.app/terms`, which **redirects to /login until the release deploys** (Privacy loads). So the release must deploy before build 7 reaches anyone |
| — | Shared form layout and keyboard: Sign in, Reset password, Account check, Create account, Report, Delete account on the iPhone 18 Pro and the iPhone SE, light and dark | Pass. Every primary button is reachable with the keyboard open (visible, or after one scroll) |

**Still needs your acceptance:**
- on a real iPhone;
- Reduce Motion and Reduce Transparency, and Dynamic Type;
- the iPhone invitation and share-link Report;
- Revoke link and Withdraw invitation in the admin queue.

The simulators ran the Debug dev build (Metro), not a Release build.

---

## 2. Enforcement (R-4): never by calendar

`OVERLOAD_ELIGIBILITY_ENFORCEMENT` is set per Vercel environment. Anything other than `current` or `all` means `off`. Under 13 is refused in every mode.

| Phase | Production value | When (your decision, never automatic) | Effect |
|---|---|---|---|
| P0 | unset (`off`) | The release (§4 step 4) | New sign-ups on the web and on build 7 must pass the check. Existing accounts and builds 1.0.0 (5) to 1.1.0 (6) work as today. |
| P1 | `current` | After the release is verified | Web accounts and build 7 hit the gate until finished. Old builds keep working (their sign-up gets Update required). |
| P2 | `all` | After build 7 is **live on the App Store** and TestFlight testers have it (recommended: within 7 days of that, R-4) | Old builds get Update required on every request until updated. |

To change it: Vercel → `gainpeak` → Settings → Environment Variables → Production → `OVERLOAD_ELIGIBILITY_ENFORCEMENT`, then redeploy Production. To roll back, remove the variable and redeploy.

---

## 3. Moderation (GAIN-377) and under 13 (GAIN-376)

**Daily, or more often:** open **Admin → Reports**. The target is to review within 24 hours, as the Terms say; this is not a guarantee.
1. Read the reason, the note and the reported words.
2. Act if needed:
   - Clear display name, Clear bio, Revoke link or Withdraw invitation;
   - suspend from **Admin → Accounts** for serious or repeated abuse.
3. **Uphold** (you acted) or **Dismiss** (no breach), with a one-line note. A report of something illegal or a threat to safety: keep the report, consider contacting the authorities, and don't purge it (§3.2).

**Under 13.** Accounts recorded as under 13 are listed under **Admin → Reports → Accounts under 13**. They are restricted everywhere and never deleted automatically.
1. If the person says it's a mistake (from the support email), use **Clear age check**. It is audited, and the account answers the check again.
2. Otherwise the account must be deleted.
   - The person can delete it themselves from the "isn't available" screen.
   - **Owner deletion (PR #564, approved 2027-01-01):** a named-account operator tool that reuses `deletion.ts`, runs a dry run first, and writes an audit entry. The procedure is in `under-13-deletion.md`. It needs migration `a2_under13_deletion_audit`.
   - Until you run it, the account stays restricted: no app access, and nothing shown to anyone.
   - Do not delete the auth user in the Supabase dashboard: that would orphan its rows.
3. Do it promptly. The exact legal deadline is a GAIN-383 question for counsel; nothing here asserts one.

**3.2 Report retention (R-5).** Resolved reports are deleted 12 months after resolution, unless you are holding one for a safety, legal or law-enforcement reason. There is no scheduler (by design), so run this monthly in the Supabase SQL editor for `gainpeak-prod`.

Preview first:

```sql
SELECT id, status, resolved_at FROM content_reports
 WHERE status <> 'open' AND resolved_at < now() - interval '12 months'
 ORDER BY resolved_at;
```

Then delete, listing any held ids in the `NOT IN` list:

```sql
DELETE FROM content_reports
 WHERE status <> 'open' AND resolved_at < now() - interval '12 months'
   AND id NOT IN ('00000000-0000-0000-0000-000000000000');
```

Audit entries keep only the action, the account id and the time. They aren't purged; the Privacy Policy describes them.

---

## 4. Production promotion and native build (dependency order)

Each step needs your approval at the point marked **owner**.

1. **Approve staging** (§1). **Done:** approved by you 2027-01-01. The real-device items are checked against build 7 before App Review.
2. **Publication date. Done:** you set **2027-01-01** (deployment the same day). All four constants in `packages/shared/src/legal/versions.ts` are `2027-01-01`, which is the "Last updated" date on both pages.
3. **Release branch from `main`** (PR #568).
   - It cherry-picks #554 to #567 and #569.
   - It includes #564 (approved 2027-01-01 with the CLAUDE.md amendment; migration a2) and the legal date.
   - It holds out every What's New entry staging has that `main` doesn't (the Release B notes and the two launch-readiness notes, §4 step 9), and `packages/shared/src/help/invitation.ts`.
4. **Production migrations (authorized 2027-01-01).** Take a backup, then apply `a0_account_eligibility`, `a1_content_reports` and `a2_under13_deletion_audit` to `gainpeak-prod` (`migration-proposal.md`). They are additive, and they must be in place before the code deploys. Confirm `OVERLOAD_ELIGIBILITY_ENFORCEMENT` is **unset** on Production (checked 2026-12-31: unset).
5. **owner — merge the release PR.** This publishes `/terms` and the updated `/privacy`.
   - Verify `/terms` and `/privacy` load on `gainpeak.app` and `www.overloadtraining.app`. Today `/terms` redirects to `/login`.
   - Verify a new web sign-up shows the age check.
   - Verify `GET /api/mobile/v1/app-config` on both domains carries `legal`, with no redirect.
   - Verify an installed 1.1.0 (6) still works, because enforcement is off.
   - Then sync `main` into `staging`.
6. **owner — reviewer account** (§6): complete its account check on the web, then approve and run the demo-history operation. **Done 2027-01-01:** the owner completed the check; history was seeded and verified (`app-review.md` §2).
7. **owner — build 1.1.0 (7) from `main`**, after step 5 (its Terms links open `gainpeak.app/terms`). **Done 2027-01-01:** EAS `85948f95`, inspected, uploaded (submission `08d7e0d9`); release record §6.
   - Use the production profile from `apps/mobile`; EAS auto-increments the build number to 7.
   - Inspect the `.ipa`:
     - `PrivacyInfo.xcprivacy` declares the accessed API types (UserDefaults, FileTimestamp, SystemBootTime, DiskSpace) and the 14 collected data types matching App Privacy, with no tracking;
     - there is no `NSFaceIDUsageDescription`;
     - the bundle id is `app.overloadtraining`;
     - the API is `gainpeak.app`.
   - The runtime fingerprint changes (R-8), so any later OTA must target build 7's runtime.
8. **owner — App Store Connect:**
   - age rating, App Privacy, listing and screenshots: done by you on 2026-12-31. App Privacy published 2027-01-01;
   - add the App Review notes and the sign-in (`app-review.md`);
   - ~~submit the build: `npm run mobile:submit:production -- --id <build id>` (dry run first)~~ (uploaded 2027-01-01). Select build 7 for version 1.1.0 once Apple finishes processing it.
9. ~~**owner — TestFlight and Release B.** Give testers build 7. Then a small release PR adds the held What's New entries:~~ **Done 2027-01-01:** build 7 is with external testers, and Release B is #576 (`main` `30ec495f`); see the release record §9.
   - the GainPeak 2.0 notes, with `2026-12-24-help-and-guides` keeping its id;
   - the two launch-readiness notes ("Report a profile or something shared with you", "Terms of Service and a quick age check"), re-dated to that day.
   - They wait because their words describe iPhone Report and an age check for everyone, which builds 1 to 6 and P0 don't have.
10. **owner — P1, then P2 enforcement** (§2), only after the App Store release is live.

---

## 5. App Store age rating 13+ (R-6)

App Store Connect → the GainPeak app → **App Information** → **Age Rating** → **Edit**. Answer the questionnaire truthfully:
- user-generated content and profiles exist;
- there is no chat or messaging;
- there is no unrestricted web access;
- there is no gambling, contests, mature themes or medical treatment information.

If the computed rating is below **13+**, choose Apple's option to set a higher age rating and select **13+**. This keeps the rating consistent with the Terms and the in-app check; Apple allows a stricter rating than the one computed. Save, then check the rating shown on the version page. The current rating is 9+. Apple's questionnaire wording changes, so confirm the exact labels on screen.

---

## 6. Reviewer account (GAIN-380, R-7)

**Planned operation. Reported for approval; not run.**
- **Tool:** `apps/web/scripts/operator/reviewer-demo/cli.ts`. It is tested on embedded Postgres in `tests/integration/reviewer-demo.int.test.ts`.
- **Target:** only the App Review account. It is named by email **and** user id; both must match, and the account must be active.
- **What it creates,** all through the app's own write functions, in one transaction:
  - every past scheduled workout of the account's existing active block, from its start to yesterday, marked completed with synthetic sets. Loads start at a plain value for the equipment and rise one step every second session, and reps alternate between the top of the range and a set or two short, so the calls show progress and hold;
  - one gym ("Home Garage") if the account has none;
  - one goal.
- **What it never does:**
  - change the plan, update or delete anything, or copy another account's numbers;
  - run if the account has other history, schedule changes, missed-day choices or cardio;
  - leave other accounts unverified: it prints the counts of other accounts' training rows before and after.
- **Idempotent:** a second run reports "already holds this history".

Run it from `apps/web` with the Production environment loaded in your own shell. Values never go in files in the repository.

Dry run first:

```bash
npx tsx --require ./scripts/demo/server-only-shim.cjs scripts/operator/reviewer-demo/cli.ts \
  --email <reviewer email> --confirm-user <reviewer uuid> \
  --confirm-ref ycxvdiklpefyhdclxyau --production
```

Check the printed workout list, then repeat the same command with `--execute`. Afterwards sign in as the reviewer: History shows the workouts, Exercise history shows calls, records and a trend, and Goals shows one goal.

Before submission, sign in to the reviewer account on the web and complete the account check (an adult date, both acknowledgements). The credential stays in `~/.overload-prod/apple-review.txt` and App Store Connect only.

---

## 7. Branch rulesets (R-9). Proposed, not applied

Today both rulesets are **disabled and target no branch**. The `main` ruleset also requires 1 approval, which you can't give on your own PR.

The proposed bodies, for `PUT /repos/troyrhodes02/gainpeak/rulesets/<id>`:

```json
{
  "name": "main",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/main"], "exclude": [] } },
  "bypass_actors": [{ "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["merge", "squash"] } },
    { "type": "required_status_checks", "parameters": {
        "strict_required_status_checks_policy": false,
        "required_status_checks": [{ "context": "Vercel" }] } }
  ]
}
```

```json
{
  "name": "staging",
  "target": "branch",
  "enforcement": "active",
  "conditions": { "ref_name": { "include": ["refs/heads/staging"], "exclude": [] } },
  "bypass_actors": [{ "actor_id": 5, "actor_type": "RepositoryRole", "bypass_mode": "pull_request" }],
  "rules": [
    { "type": "deletion" },
    { "type": "non_fast_forward" },
    { "type": "pull_request", "parameters": {
        "required_approving_review_count": 0,
        "dismiss_stale_reviews_on_push": false,
        "require_code_owner_review": false,
        "require_last_push_approval": false,
        "required_review_thread_resolution": false,
        "allowed_merge_methods": ["merge", "squash"] } }
  ]
}
```

The ids are `27150258` (main) and `27150475` (staging). `actor_id` 5 is the repository admin role. On approval they are applied with `gh api -X PUT repos/troyrhodes02/gainpeak/rulesets/<id> --input <file>`.

One effect to know: direct pushes to `staging` and `main` stop working. That matches the workflow, because everything already goes through PRs.

---

## 8. Stray Expo project and Apple App ID (R-11). Investigated, nothing deleted

| Object | Identifier | Origin | In use? |
|---|---|---|---|
| Expo project | `c63944a8-8c3a-4825-bc37-b9fb3868e871` | An `eas-cli` run at the repository root on 2026-12-24 (GAIN-381) | Nothing in the repository references it. The real project is `@wtrhodes/overload` (`3b322e4a-…`). `mobile:submit:production` refuses the stray project and bundle id. |
| Apple App ID | `com.wtrhodes.overloadtraining` | The same run (EAS registers a bundle id for a new project) | Not the app's bundle (`app.overloadtraining`). Not tied to App Store Connect app `6839827459`. |

Their remote state (builds, updates, credentials, provisioning profiles) is readable only in the consoles. Check before deleting:
1. **expo.dev:**
   - the project's Builds, Updates and Credentials pages should be empty, apart from anything that run created;
   - deleting the project removes only that project, never `@wtrhodes/overload`.
2. **Apple Developer → Identifiers → `com.wtrhodes.overloadtraining`:**
   - confirm no app record or provisioning profile uses it;
   - deleting an App ID can't be undone, and that identifier can't be registered again. It's never needed, so that's harmless.
   - Delete any provisioning profile EAS made for it under **Profiles**.

Both deletions are yours, after you've checked.

---

## 9. Legal and long-term items (GAIN-383)

None of these is marked satisfied by this work.

**Before the public launch (your decision, or counsel's):**
- **Owner deletion of an under-13 account:** the tool and the CLAUDE.md amendment are approved (2027-01-01; PR #564, `under-13-deletion.md`). The tool doesn't decide deadlines, retention or parental contact; those stay open here.
- **Under-13 timeline:** confirm how quickly an under-13 account must be deleted, and whether parental contact is needed (COPPA and state laws).
- **Teen accounts:** confirm that the guardian acknowledgment for 13 to 17 is sufficient where you offer the app. Some state laws add duties for minors' accounts.
- **Terms:** confirm the governing law, dispute and liability sections in `terms-of-service.md`, and the operator name shown in the Terms. They were reviewed by you, not by an attorney.
- **Retention:** confirm the 12-month report retention and the deletion of acceptance records with the account (R-3). Some jurisdictions expect proof of consent to be kept, so flag it to counsel if you sell outside the US.
- **Account deletion:** in-app deletion is in place.

**Long-term:**
- the DMCA designated-agent registration (Terms §11);
- an attorney review of the Terms and Privacy Policy;
- data-protection terms with providers, for EU/UK users;
- a periodic review of the disallowed-words list.
