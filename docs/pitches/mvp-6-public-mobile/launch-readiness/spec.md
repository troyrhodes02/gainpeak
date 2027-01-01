# Launch readiness: implementation spec

**Covers:**
- GAIN-104: Terms page and links.
- GAIN-376: age eligibility and legal acceptance.
- GAIN-377: reports, moderation and filtering.
- GAIN-378: Privacy Policy.
- GAIN-379: safety line.
- GAIN-378 R-8: native privacy manifest.

**Reads:**
- `migration-proposal.md` (approved 2026-12-30): schema, API, enforcement, rollout;
- `design.md`: screens and words;
- `preview.tsx`: the visual contract;
- `terms-of-service.md`: the Terms text.

**Visual references:** Balanced (`docs/design/round3/`). These screens reuse AuthCard, the sign-up form, Dialog/Sheet, the admin feedback table and detail, and the privacy page frame. Baselines are new Playwright captures of `/eligibility`, `/eligibility/unavailable`, `/terms`, `/admin/reports` and the report dialog.

## 1. Modules and their single writers

| Concern | Module | Rule |
|---|---|---|
| Age arithmetic, date parsing | `packages/shared/src/accounts/age.ts` | Pure. `parseBirthDate`, `ageOn`, `classifyAge`. No I/O, never logs |
| Legal versions | `packages/shared/src/legal/versions.ts` | `TERMS_VERSION`, `TERMS_REQUIRED_VERSION`, `PRIVACY_VERSION`, `PRIVACY_REQUIRED_VERSION`, paths |
| Eligibility contract | `packages/shared/src/contracts/eligibility.ts` | `EligibilityDto`, request type, `CLIENT_CAPABILITIES_HEADER`, `ELIGIBILITY_CAPABILITY` |
| Eligibility state and writes | `apps/web/src/lib/accounts/eligibility.ts` | **The only writer** of `profiles.age_eligibility`, `age_determined_at`, `guardian_permission_at` and of `legal_acceptances` (guard test) |
| Enforcement decision | `apps/web/src/lib/accounts/eligibility-gate.ts` | Pure `gateDecision({ state, mode, client, exempt })` and `enforcementMode(env)` |
| Text filter | `packages/shared/src/moderation/filter.ts` | Pure `containsDisallowed(text, { whole })`, curated list in `terms.ts` |
| Reports (lifter side) | `apps/web/src/lib/social/reports.ts` | **The only writer** of `content_reports` for lifters; target resolution through `social-access.ts` / `workout-share-access.ts` |
| Report owner resolution | `social-access.ts` `reportTargetForPerson`, `reportTargetForInvitation`; `workout-share-access.ts` `shareOwnerForReport` | Return the owner id to the reports module only (guard pins callers) |
| Reports (admin side) | `apps/web/src/lib/data/admin/reports.ts` | `requireAdmin`/`assertAdmin`, `inAdminTx`, audited |

## 2. Eligibility state

`eligibilityState(row, accepted)` produces `EligibilityDto`:

- `state`:
  - `"under_13"` when `age_eligibility = under_13`;
  - otherwise `"complete"` when the age is determined, guardian permission is recorded for a minor, and terms and privacy are accepted at or above their `*_REQUIRED_VERSION`;
  - otherwise `"required"`.
- `needs`: a subset of `age`, `guardian`, `terms`, `privacy`.
- `termsVersion`, `privacyVersion`: the current versions to accept.

The profile read joins `legal_acceptances` for the two required versions in the same query as the account state, through `resolveAccountState` and `resolveExistingAccountState`, so no extra round trip is added.

## 3. Submissions (`submitEligibility(account, input, client)`)

1. **The account isn't determined yet:**
   - `birthDate` is required. Parse it with `parseBirthDate`; any invalid input gives field error `birthDate` "Enter a real date." without echoing the value.
   - Classify it on today's date in the account's time zone.
   - `under_13`: record the outcome only (no acceptances), then return `state: under_13`.
   - `minor` without `guardianPermission === true`: field error `guardianPermission`, and **nothing is written**.
2. **The account is already determined:** a submitted `birthDate` is ignored. The outcome never changes (R-1 rules).
3. `acceptTermsVersion` must equal `TERMS_VERSION`, else field error `terms`. `acknowledgePrivacyVersion` must equal `PRIVACY_VERSION`, else field error `privacy`.
4. **One scoped transaction:**
   - `profile.updateMany` where `ageEligibility: null` sets the outcome, `ageDeterminedAt` and `guardianPermissionAt` (minor only);
   - `legalAcceptance.createMany` with `skipDuplicates`.

   This is idempotent: a replay changes nothing and returns the same state.
5. The date of birth never leaves the function. No field, log or error carries it.

**Sign-up** (`signUp`) gains `eligibility?: { birthDate, guardianPermission, acceptTermsVersion, acknowledgePrivacyVersion }` and a `requireEligibility` flag.

- When the flag is set, the same checks run with the other field checks, before `createConfirmedUser`.
- An under-13 date returns a new outcome, `{ kind: "age_ineligible" }`, **before** any field feedback. Nothing is created, and the attempt is counted in the `age_check` throttle (5 an hour per fingerprint). Past that limit the answer is `rate_limited`.
- After `establishProfile`, the eligibility write runs inside the same compensated `try`, so an account is never left without its record.

## 4. Enforcement (`OVERLOAD_ELIGIBILITY_ENFORCEMENT`)

`enforcementMode(env)` is `"current"` or `"all"` only for those exact values; anything else, including unset or invalid, is `"off"`. Invalid values log the variable name once.

`gateDecision` returns `allow`, `eligibility_required` (403), `age_ineligible` (403) or `upgrade_required` (426):

| state | mode | capable client (header) | legacy client | web |
|---|---|---|---|---|
| complete | any | allow | allow | allow |
| under_13 | any | 403 `age_ineligible` | 426 | redirect `/eligibility/unavailable` |
| required | off | allow | allow | allow |
| required | current | 403 `eligibility_required` | allow (temporary, see R-2) | redirect `/eligibility` |
| required | all | 403 `eligibility_required` | 426 | redirect `/eligibility` |

**Exempt mobile routes** (they still need a token and an active account):
- `GET /me`
- `POST /me/eligibility`
- `/me/export`
- `/me/delete`
- `/me/deletion-inventory`
- `/feedback`

`mobileRoute(handler, { eligibility: "exempt" })` marks them, and a guard test pins exactly this list.

**Web exempt surfaces:**
- the `/eligibility` pages (they use `requireAccountForEligibility()`);
- `requireAccountForDataRights()` (export and delete);
- sign-out;
- public pages.

**Mobile sign-up:**
- A capable client must send the eligibility fields.
- A legacy client gets **426 "Update GainPeak to create an account."** when the mode isn't `off`, or creates an undetermined account (today's behavior) when it is `off`.

## 5. Reports

**`POST /api/mobile/v1/reports`** and the web server action `reportAction` both call `submitReport(account, { target: { kind, ref }, reason, note? })`.

- **Validation:** `kind` is in the enum; `ref` is a username, invitation UUID or share code; `reason` is in the enum; `note` is trimmed, empty becomes null, and the maximum is 500.
- **Resolving the target:**
  - profile: `resolvePerson`; null gives `not_found`; reporting yourself gives `validation_error`;
  - invitation: `invitationForRecipient` (incoming only);
  - share link: `readShareByCode`, own share excluded.

  The snapshot is built from what the reporter could see. A profile gives `{username, displayName, bio}`. An invitation or share gives `{title, kind, sender username, item names}` from the frozen snapshot: names only, never weights or reps.
- **Throttle:** `content_report`, 10 a day per account.
- **Deduplication:** an open duplicate (by the unique partial index) returns success without a second row.

**Admin** (`/admin/reports`, `/admin/reports/[id]`):
- list and detail;
- actions: `resolveReport` (upheld or dismissed, note required), `clearProfileField` (displayName or bio set to null), `revokeShareByAdmin`, `withdrawInvitationByAdmin`;
- each action is audited, inside `inAdminTx`;
- the admin gate gains `ContentReport` rules, `Profile` display name and bio (read, and clearing to null), `WorkoutShare` (`revokedAt`), and `ShareInvitation` (`status`, `respondedAt`).

**Share-link fix.** `readShareByCode` returns `null` when the viewer isn't the owner and either:
- the owner is not active; or
- a block exists in either direction.

## 6. Filter

- **Normalization:** lowercase, NFKD with accents removed, and leetspeak folded (`0→o 1→i 3→e 4→a 5→s 7→t @→a $→s`).
- **Matching:**
  - usernames: separators removed and the whole string compared, then checked for any listed term as a substring of the joined handle (curated slurs only, never short ambiguous words);
  - free text: word-boundary match.
- **Applied server-side to:** username (signup and change), display name, bio, share and invitation titles, and the item names frozen into a share snapshot (custom exercise names, cardio types, session names).
- **Answers:**
  - usernames: the neutral `USERNAME_NOT_AVAILABLE`;
  - other fields: "That includes words GainPeak doesn't allow. Change it and try again."
- Private training content is never filtered.

## 7. Terms, Privacy, safety, native

- **`/terms`** in `(marketing)`: added to `MARKETING_PATHS`, the indexable paths and the sitemap, and linked in the footer, sign-up, the gate, web Settings, iOS Settings, Help, and the Privacy Policy.
- **Privacy Policy:** the GAIN-378 corrections, with the date moved.
- **Safety line:** shared copy in `packages/shared/src/legal/safety.ts`, rendered by the web call "why" popover, Exercise history "Next time", the summary's next-time list, and the iOS call-reason sheet.
- **iOS** (`app.config.ts`): `["expo-secure-store", { faceIDPermission: false }]`, plus explicit `ios.privacyManifests` for UserDefaults CA92.1, FileTimestamp C617.1/0A2A.1/3B52.1, SystemBootTime 35F9.1, DiskSpace E174.1/85F4.1, and tracking false. These change the fingerprint, so they ship only in build 7.

## Resolved decisions

- **RD-1. Header name and value: `X-Overload-Client-Capabilities: eligibility-v1`**, as proposed and approved (R-2). It mirrors the `X-Overload-Weight-Units` precedent, a header rather than the app version, so a JS update can make an older build capable.
  - **It is never trusted.** It only chooses the response form for incomplete accounts, and omitting it never grants more than a legacy build gets.
  - **The one residual window is `current` mode.** There, an existing undetermined account on a header-less client isn't gated. This is the approved P1 legacy concession (R-4). It ends when the owner sets `all`, and the handoff recommends doing that as soon as build 7 is available.
  - Authority: owner approval R-2/R-4.
- **RD-2. Legacy sign-up is refused (426) whenever enforcement is on.** This closes a sign-up bypass, because omitting the header can't create an unchecked account, and old builds already show Update required on any 426 (`apps/mobile/src/api/client.ts`). Authority: the owner brief, "old-client registration … update-required experience".
- **RD-3. Under-13 restriction applies in every mode, `off` included.** Turning enforcement off (rollback) never reopens an account recorded as under 13. Authority: "handle … under 13 conservatively".
- **RD-4. Date entry is three numeric fields on both clients, not a native picker.** No native module is needed, it is neutral by construction, and the native work stays JavaScript. Authority: design §1, no new dependency (CLAUDE.md).
- **RD-5. The client computes "minor" only to show the guardian line.** The server alone decides. Authority: design §1.
- **RD-6. `age_check` throttle: 5 refusals an hour per fingerprint.** Authority: judgment, mirroring the signup throttle.
- **RD-7. `content_report` throttle: 10 a day per account.** Authority: proposal §2.
- **RD-8. The inbox history fix is deferred (non-blocking).** Proposal §2's second "blocking fix" changes the incoming-invitation DTO the installed builds read. Exposure is limited to a username the recipient already received. It isn't required by Guideline 1.2, which share links (fixed) were. It is recorded for GAIN-383/backlog. Authority: scope freeze in the 2026-12-30 brief.
- **RD-9. No export button on the unavailable screen.** A request from a parent or guardian goes through support. Delete stays available. Authority: design §5.
- **RD-10. Acceptance records are deleted with the account** (R-3). The deletion order adds `LegalAcceptance` before `Profile`.
- **RD-11. Reports keep no foreign keys** and are not deleted with either account (R-5). The 12-month snapshot and note purge is a documented owner step: runbook SQL, no scheduler (CLAUDE.md: no cron).
- **RD-12. Report on a person's profile at every width** (staging acceptance, 2026-12-31). Report was added to the profile's "···" menu, but from 1024 px that menu drew only for an incoming request or no relationship (Overload 2.0 RD-B-85, which predates Report). So a friend, a requested person or a blocked account had no Report on a desktop web browser. The pane's "···" now draws in every resolved state. Block also stays in Friends ▾ and Requested ▾, so Block appears twice there from 1024 px. This is accepted, because Guideline 1.2 needs Report reachable from every profile. It supersedes RD-B-85's incoming-or-none rule. The iPhone's header "···" already has Report in every state. Authority: Guideline 1.2 (proposal §1); design §6 ("Report, after Block").

## Open questions

None block implementation. The legal items are tracked in GAIN-383.
