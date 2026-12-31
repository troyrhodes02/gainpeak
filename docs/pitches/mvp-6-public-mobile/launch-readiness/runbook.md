# Launch readiness — owner runbook

What you do outside the codebase. Nothing in this file has been done to Production. No credential appears here.

**On staging (2026-12-30):**

| PR | Commit | Contents |
|---|---|---|
| #556 | `c68aee06` | Web and API: eligibility, reports and moderation, Terms, Privacy, safety line, migrations a0/a1, reviewer demo-history tool |
| #557 | `b8152e8c` | iPhone: account check, sign-up age check, Report, safety line, R-8 manifest |
| this PR | | Release notes and this runbook |

**gainpeak-dev** has migrations `a0_account_eligibility` and `a1_content_reports`. Production has neither.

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
2. Otherwise the account must be deleted. **There is no owner-side deletion today.**
   - CLAUDE.md makes account deletion user-initiated only (`deletion.ts`), and the admin area can suspend but not delete.
   - Until you decide, the account stays restricted: no app access, nothing shown to anyone. The person can delete it themselves from the "isn't available" screen.
   - Do not delete the auth user in the Supabase dashboard: that would orphan its rows.
   - **Decision needed (GAIN-383):** approve a named-account operator deletion that reuses `deletion.ts` (a dry run, then one transaction, with an audit entry). It would be a new, narrow exception to the deletion invariant.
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

1. **Approve staging** (§1).
2. **Set the publication date (D-16).**
   - In a release branch, set `TERMS_VERSION`, `TERMS_REQUIRED_VERSION`, `PRIVACY_VERSION` and `PRIVACY_REQUIRED_VERSION` in `packages/shared/src/legal/versions.ts` to the real Production publication date. They are provisionally `2026-12-31`.
   - Re-date the two release notes, and their ids, to that day.
   - Keep the published Release B id `2026-12-24-help-and-guides`. Never ship the staging id.
3. **Release branch from `main`** (run step):
   - cherry-pick `c68aee06`, `b8152e8c` and this PR's commit, plus the step 2 edits;
   - also cherry-pick the GAIN-385 fix (#561, `FormScreen` insets: Profile's Save and every account form). It is iPhone-only, so it reaches users only through build 7. Cherry-pick the 2026-12-31 docs too (App Privacy, listing, App Review notes). If you approve the Privacy Policy wording in `app-privacy-answers.md`, add it here as well;
   - compare the diff with staging, run the full suite and the build, and open the release PR to `main`.
4. **owner — Production migrations.** Take a backup, then apply `a0_account_eligibility` and `a1_content_reports` to `gainpeak-prod`. They are additive, and they must be in place before the code deploys. Confirm `OVERLOAD_ELIGIBILITY_ENFORCEMENT` is **unset** on Production.
5. **owner — merge the release PR.** This publishes `/terms` and the updated `/privacy`.
   - Verify: `/terms` and `/privacy` load;
   - verify: a new web sign-up shows the age check;
   - verify: `GET /api/mobile/v1/app-config` on both domains carries `legal`;
   - verify: an installed 1.1.0 (6) still works, because enforcement is off.
   - Then sync `main` into `staging`.
6. **owner — reviewer account** (§6): complete its account check on the web, then approve and run the demo-history operation.
7. **owner — build 1.1.0 (7) from `main`.**
   - Use the production profile from `apps/mobile`; EAS auto-increments the build number to 7.
   - Inspect the `.ipa`:
     - `PrivacyInfo.xcprivacy` declares UserDefaults, FileTimestamp, SystemBootTime and DiskSpace;
     - there is no `NSFaceIDUsageDescription`;
     - the bundle id is `app.overloadtraining`;
     - the API is `gainpeak.app`.
   - The runtime fingerprint changes (R-8), so any later OTA must target build 7's runtime.
8. **owner — App Store Connect:**
   - set the age rating (§5);
   - answer App Privacy (`app-privacy-answers.md`): make the five changes at the top of that file, then publish;
   - enter the description and access wording (`app-store-listing.md`), and upload the six screenshots to the iPhone 6.3" (Dynamic Island, medium) slot in order 01 to 06 (`docs/marketing/appstore-screenshots.md`);
   - add the App Review notes and the sign-in (`app-review.md`);
   - submit: `npm run mobile:submit:production -- --id <build>` (dry run first).
9. **owner — TestFlight and Release B.** Give testers build 7. Release B notes, which keep their id, go out when testers have it.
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
- **Owner deletion of an under-13 account:** this doesn't exist (§3). Approve a named-account operator deletion through `deletion.ts`, or accept restriction plus self-deletion until then.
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
