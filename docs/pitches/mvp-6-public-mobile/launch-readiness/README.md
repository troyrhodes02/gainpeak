# GainPeak public App Store launch readiness (target 2027-01-01)

This is the owner brief "Final Pre-Launch Engineering and Legal Readiness" (2026-12-25), organized as eight workstreams. Client scope is **both** web and iOS (admin is web-only). Gating capability: **Free** for everything here, since safety and legal features are never Pro.

| Document | Purpose |
|---|---|
| `terms-of-service.md` | Final Terms text with D-1 to D-16 applied (GAIN-104) |
| `migration-proposal.md` | Migrations `a0` and `a1`, API, enforcement switch, rollout, rollback. **Awaiting approval** |
| `app-privacy-answers.md` | Owner guide for the App Store Connect App Privacy questionnaire, plus native manifest and permission audit (GAIN-378) |
| `app-review.md` | Reviewer access, draft App Review notes, rejection-risk audit (GAIN-380) |
| `design.md`, `preview.tsx`, `spec.md` | Screens and words, the visual contract, and the implementation contract with its resolved decisions |
| `runbook.md` | Owner steps: migrations, enforcement switch, App Store Connect, build 7. Written with the spec |

## Tickets

| Ticket | Workstream | State |
|---|---|---|
| GAIN-104 | 1. Terms of Service | Text final (this folder); page, links and tests next |
| GAIN-376 | 2. Age eligibility and legal acceptance (launch-blocking) | Design proposed; migration `a0` awaiting approval |
| GAIN-377 | 3. UGC safety: report, queue, filter (launch-blocking) | Design proposed; migration `a1` awaiting approval |
| GAIN-378 | 4. Privacy Policy corrections and App Privacy audit | Audit done; policy text written with GAIN-376/377 |
| GAIN-379 | 5. Training-safety note | Next, with the design doc |
| GAIN-380 | 6. Reviewer access, review notes, risk audit | Done here; seeding needs approval |
| GAIN-381 | 7. EAS and repo housekeeping | PR #554 (tooling and docs) |
| GAIN-382 | 8. Release coordination and build 1.1.0 (7) | Facts below; build needs authorization |
| GAIN-383 | Owner and legal follow-ups | Owner |

## Dependency order

1. **Now, no further decisions needed:** GAIN-381 (#554); this plan; the Terms text; the App Privacy and review documents.
2. **After this plan is approved:** the design doc and preview for the UI parts of GAIN-376, 377 and 379 (the spec follows).
3. **After the migration approval (P0):**
   - GAIN-376 eligibility core: the shared age rules, `eligibility.ts`, the gate in `requireAccount` and the mobile pipeline, `/eligibility` and the sign-up additions on the web, then the native screens.
   - GAIN-377 in parallel: the filter, reports, admin queue and share-link block fix.
4. **GAIN-104 page and GAIN-378 policy:**
   - `/terms` page and links: footer, sign-up, auth support card, web Settings, Help destination, native Settings row, privacy cross-link (D-13), sitemap, public routes.
   - Policy update: ImprovMX, App Store distribution, age processing, acceptance records, guardian acknowledgment, reports.

   Both go to staging together with 3, because the text describes those features.
5. **GAIN-379** safety note: copy and a help link only, no engine change.
6. **Staging review** (web on staging; iOS through a `staging`-channel OTA to the dev build), then **one release PR to `main`** with migrations `a0` and `a1`. That release needs separate Production approval.
7. **Build 1.1.0 (7)** from `main` (authorization needed), then TestFlight, then App Store submission (owner), then enforcement P2.

## Workstream design summaries

**GAIN-376, eligibility and acceptance.** Full detail is in `migration-proposal.md`.
- **New users:**
  - the sign-up form gains a neutral date-of-birth field with no default and no preset year: three empty fields (Month, Day, Year) on the web and the iOS date entry, with no eligible date pre-selected;
  - a guardian-permission checkbox appears only after the server says the date is a minor's;
  - two separate checkboxes: "I agree to the Terms of Service" and "I've read the Privacy Policy", each linking to its page, which opens in a new tab on the web or the browser on iOS;
  - the server decides; under 13 creates nothing.
- **Existing users:** a dedicated "Before you continue" screen that can't be dismissed. It shows date of birth, the acknowledgements, and links to the Terms and Policy. The only other actions are Sign out, Help and Delete account. Finishing on the web counts on iOS and the reverse, because the state lives on the account.
- **Under 13:** an "Account unavailable" screen with Sign out, Contact support, the legal pages, and Delete account. Nothing is deleted automatically. The owner process for that case is in the runbook:
  - the owner reviews within the legal timeline (GAIN-383);
  - then deletes through the account-deletion module as a named-account operator task;
  - or clears a genuine mistake with the audited reset.

**GAIN-377, reporting and moderation.**
- **Report entry points:** "Report" in the profile "…" menu (web dropdown, iOS action sheet), on received invitations, and on an opened share link.
- **The report sheet:** six reasons, an optional note of up to 500 characters, and the line "We aim to review reports within 24 hours." After submitting, it offers "Block @username".
- **Admin:** a "Reports" queue beside Feedback, with open, actioned and dismissed states and a resolution note. Admin actions:
  - suspend (existing);
  - clear the display name or bio;
  - revoke a share link or withdraw an invitation.

  Every action is audited. The reported person is never shown the reporter.
- **Filter:**
  - a curated, in-house term list in `packages/shared/src/moderation/`, so the client can warn early while the server decides;
  - normalized and word-boundary matched (whole-string for usernames) to avoid false matches like "Scunthorpe";
  - applied to usernames, display names, bios, and the titles, session names, custom exercise names and cardio types frozen into a share;
  - private training content is never filtered;
  - no third-party moderation service. It can't catch everything, and the Terms and review notes say so.
- **Blocking fixes:** share links refuse blocked and suspended owners, and inbox history hides blocked senders.
- **Owner moderation workflow:** written in the runbook (daily queue check, the actions, retention).

**GAIN-379, safety note.** One quiet line where a call's reason is shown: the web "why" popover and Exercise history "Next time", and the iOS reason sheet. The line reads: "Estimates from your own log, not medical advice. Never lift more than you can lift safely today." It links to the help article "How GainPeak makes its calls" (new or extended) and Terms §4–5. The line never appears on set rows or during set entry. No progression code changes; a guard test keeps `packages/shared/src/progression/**` unchanged.

**GAIN-378, Privacy Policy changes.** Each item is grounded in the code:
- **ImprovMX** is added as a provider. It forwards support@gainpeak.app (owner-confirmed vendor).
- **The iPhone section** covers the App Store as well as TestFlight.
- **"What we collect"** gains:
  - the age check: date of birth checked, not stored; the outcome and time stored; guardian permission acknowledgment and time;
  - Terms and Privacy acceptance versions and times;
  - reports: reporter, reported account, reason, note, and a copy of what was reported, kept as moderation records;
  - the lb/kg unit.
- **Expo's update check** may send a launch-crash message.
- **The Children section** is corrected.
- **A Terms link** is added (D-13).
- **The date** is set to the actual publication date.

## Release coordination (GAIN-382)

**Build 1.1.0 (6):**
- EAS build `aad9c8e7-ea3b-4b80-8ade-bd5dc6c0a4d4`, finished 2026-12-25 03:19 UTC;
- bundle `app.overloadtraining`, channel `production`;
- runtime fingerprint `dfb6b0a1d9e96abf99b2499cd80aa8798aaa32b6`;
- built from commit **`8be1db3e` (the `staging` merge commit, not `main`)**. Staging differs from `main` only in four release-note and invitation files. The iPhone app reads release notes and the Help invitation from the server, so build 6 behaves as `main` would. **Build 7 must be built from `main`.**

**Tester availability of build 6:** not visible from this Mac (no App Store Connect access). **Owner:** confirm it's in the "iOS GainPeak Beta" group and has passed Beta App Review. Only then publish release B's held notes (keeping the id `2026-12-24-help-and-guides`).

**Build 1.1.0 (7) candidate, to verify before authorization:**
- marketing version 1.1.0, build number 7 (EAS remote auto-increment);
- source: the release merge commit on `main`;
- the runtime fingerprint will change, because build 7 has the Face ID plugin option and, if adopted, explicit privacy manifests. Any later OTA must match build 7's runtime;
- Production environment and API domain `https://gainpeak.app`;
- bundle `app.overloadtraining`;
- submitted with `npm run mobile:submit:production -- --id <build>`.

**Release notes:** one new note per feature, without duplication:
- "Terms of Service and a quick age check";
- "Report a profile or shared item".

The safety line itself needs no note.

## Repository safeguards (recommendation; remote rulesets unchanged)

Today the `main` and `staging` rulesets exist but are **disabled and target no branches**. The `main` one requires 1 approving review, which a solo developer can't give on their own PR, so enabling it as-is would block releases. **Recommended for your approval:**
- `main`: target the default branch; block deletion and force-push; require a pull request with **0** required approvals; require the `Vercel` commit status; allow squash and merge-commit merges.
- `staging`: block deletion and force-push; require a pull request with 0 approvals; allow squash (features) and merge commits (syncs).
- Bypass: the repository admin role, in "pull request" mode only, for emergencies.

Separately, the repository is **public**. That is your decision to confirm. No secret is committed; only the Vercel team slug appears.

## Owner decisions (approved 2026-12-30)

All of R-1 to R-11 below were approved on 2026-12-30 as owner implementation policies (not attorney-reviewed conclusions), with the conditions recorded in the owner brief: no Production enforcement by calendar, R-7 seeding reported before it runs, R-9 and R-11 shown before any remote change.

| Ref | Decision | Recommendation |
|---|---|---|
| R-1 | 29 February birthdays in non-leap years | Count the birthday as 1 March |
| R-2 | How the server recognizes build 7 | `X-Overload-Client-Capabilities: eligibility-v1` header (keeps 1.1.0 (7)) |
| R-3 | Acceptance records when an account is deleted | Delete them with the account (data minimization) |
| R-4 | Enforcement phases and the P2 deadline | P1 at release, then `current`; P2 `all` at most 7 days after build 7 is on the App Store |
| R-5 | Report retention | Keep as moderation records; delete the snapshot and note 12 months after resolution |
| R-6 | Age rating | Change from 9+ to **13+** to match eligibility |
| R-7 | Reviewer synthetic history on Production | Approve the create-only operator task (app-review.md §2.2) |
| R-8 | Build 7 native changes | Face ID option off; explicit privacy manifest |
| R-9 | Branch rulesets | As recommended above |
| R-10 | App Privacy answers | Declare Device ID and Crash Data (not linked); Analytics on Product Interaction |
| R-11 | Stray remote objects from the 2026-12-24 root run | Check expo.dev for project `c63944a8…` and Apple Developer for App ID `com.wtrhodes.overloadtraining`; delete if unused (your step) |
