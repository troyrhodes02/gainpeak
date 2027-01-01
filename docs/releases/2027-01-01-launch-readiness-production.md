# Release: Launch readiness (web, API, Privacy, Terms; iPhone build 1.1.0 (7) next)

**Scope:**
- the eligibility age check (13+) and versioned Terms and Privacy acceptance (GAIN-376, GAIN-104);
- reports and moderation, and the text filter (GAIN-377);
- the Privacy Policy corrections and the iOS manifest (GAIN-378);
- the safety line (GAIN-379);
- the reviewer demo-history tool (GAIN-380);
- the named under-13 deletion tool (GAIN-383);
- the FormScreen insets (GAIN-385, iPhone build 7).

**Owner-authorized on 2027-01-01:**
- the publication date;
- #564 and its CLAUDE.md amendment;
- the Production backup and migrations, and the merge.

**Free:** no capability gate. No billing change, no OTA, no enforcement change.

## 1. Release PR

**#568**, squash-merged into `main` as **`930b82d6`** at 19:52:51Z.
- It was cut from `main` `d981815c` and cherry-picks #554–#567, #569 and #570.
- Final release commit: `551a66e9`.
- The diff against staging was exactly the 4 held What's New files:
  - `entries.ts`, `invitation.ts`, `release-notes-catalog.test.ts` and `gainpeak-copy-guard.test.ts`;
  - Production keeps the published `2026-12-24-help-and-guides`;
  - the GainPeak 2.0 notes and the two launch-readiness notes wait for **Release B**, once build 7 is with testers.

**Checks on `551a66e9`:**

| Check | Result |
| --- | --- |
| prettier (tracked), lint, typecheck | Pass |
| `npm test` | mobile 1,885, web 5,880 |
| `npm run test:integration` | 161 suites, 2,737 tests (all 41 migrations, drift check) |
| `next build`, Vercel preview | Pass |

**Year-turn test defects found and fixed before release (tests only):** #567 (record labels, app-config `legal`) and #569 (iPhone Between you).

**Known flake:** `import-pdf` / `import-errors`, a jest-runtime 30.5.2 ESM dynamic-import race on Node 26. It is not product code.

## 2. Production database

| Step | Result |
| --- | --- |
| Identity | `DIRECT_URL` and Supabase URL on ref `ycxvdiklpefyhdclxyau` (us-east-1 pooler); dev marker absent; Postgres 17.11, 16 MB; 38 migrations (`9z`), 0 unfinished; 0 tables without RLS |
| Backup | `pg_dump` custom format, public schema, 19:50Z, 384 KB, 37 table-data entries. Kept privately on the owner's machine under `~/.overload-prod/backups/` (mode 600) |
| Restore test | Restored into a throwaway Postgres: 37/37 tables match Production (counts and content hashes), 3,837 rows |
| Migrate | 19:51:28–19:51:34Z, `lock_timeout` 5s: `a0_account_eligibility`, `a1_content_reports`, `a2_under13_deletion_audit`; `migrate status` up to date |
| After | 36 pre-existing data tables identical over their original columns (only `_prisma_migrations` +3): 1,294 sets, 630 logged exercises, 113 workouts, 112 baselines unchanged. New tables RLS on, 0 policies, 0 rows. New profile columns nullable, NULL on all 18. Constraints validated; triggers and enum values present |

Recovery follows the GAIN-373 runbook §9.6 approach. Never restore the dump over Production: it would drop everything logged since the backup. To withdraw the release, promote the previous Production deployment (Instant Rollback) and keep the additive schema; the previous code ignores it.

## 3. Production verification (after deploy)

- **Both hosts** (`gainpeak.app`, `www.overloadtraining.app`, no redirect):
  - `/`, `/login`, `/signup`, `/privacy`, `/pricing` and `/terms` return 200;
  - Terms and Privacy both say "Last updated January 1, 2027".
- **App-config on both hosts:** `legal` is `{termsVersion: 2027-01-01, privacyVersion: 2027-01-01}`, `supportEmail` is `support@gainpeak.app`, `minimumAppVersion` is 0.0.0, and `signupMode` is public.
- **Sign-up** has the date of birth, the 13+ line, and the Terms and Privacy acknowledgements. There is no invite code.
- **Mobile API:**
  - the contract changes only add things;
  - authenticated routes answer 401 without a token for app versions 1.0.0 and 1.1.0 (no forced upgrade);
  - with enforcement unset, installed builds are not gated.
- **Production config is byte-identical before and after** (13 values):
  - `STRIPE_BILLING_ENABLED=false` and `OVERLOAD_FREE_PRO_PERIOD=true` (Pro included for everyone, as the listing says; Pricing shows it);
  - `OVERLOAD_ELIGIBILITY_ENFORCEMENT` unset.
- **Not verified:**
  - a signed-in Production session (no Production test account; not created);
  - Vercel runtime logs (the CLI returned no records, so inconclusive).

## 4. Sync

**#571** (merge commit `349d7710`) synced `main` into `staging`. Staging's tree did not change, and the 4 held files are the only difference.

## 5. Next (owner)

See `docs/pitches/mvp-6-public-mobile/launch-readiness/runbook.md` §4, steps 6 to 10:
- ~~the reviewer account check, then the demo-history dry run and its approval~~ (done, §7);
- ~~build 1.1.0 (7) from `930b82d6`~~ (uploaded, §6). Its production runtime fingerprint is `c5f23b0f2ed68cca2cd664fb749252fff6616968`, new, so build 6's runtime is not OTA-compatible with it;
- App Store Connect;
- ~~Release B~~ (done, §9);
- P1/P2 enforcement only after the App Store release is live.

## 6. iPhone build 1.1.0 (7) (owner-authorized 2027-01-01; uploaded, not submitted for review)

**Build:**
- EAS build **`85948f95-ce88-42d0-a2b4-bfb268da6c78`**: production profile, store distribution, channel `production`, SDK 58.
- Commit `930b82d6`. Built 20:21–20:28Z.
- Runtime and fingerprint `c5f23b0f2ed68cca2cd664fb749252fff6616968` (new; build 6's runtime is not OTA-compatible).

**Built from a clean clone of `main` at `930b82d6`, not the working checkout.** With `requireCommit` off, EAS uploads untracked files, and the checkout holds owner files that must not leave the machine. The resolved production config and fingerprint were identical to the checkout's.

**`.ipa` inspection** (21.4 MB):

| Check | Result |
| --- | --- |
| Identity | `app.overloadtraining`, 1.1.0 (7), "GainPeak"; App Store profile; no `get-task-allow`; URL schemes `overload`, `app.overloadtraining`, `exp+overload` (no `overload-dev`); no dev launcher |
| Purpose strings | Camera, microphone, photo library and photo library add only. **No Face ID** (build 6 had one). No location, contacts, Health or tracking |
| ATS | `NSAllowsArbitraryLoads` false. `NSAllowsLocalNetworking` true comes from Expo's prebuild template (`expo-template-bare-minimum` 58.0.41) and is identical in build 6. The production config intends no local-network exception, and its test checks only the config level. The app makes no plain-HTTP or local-network requests, so the risk is low. Removal is tracked as GAIN-387, for the next native build |
| Export compliance | `ITSAppUsesNonExemptEncryption` false (from `ios.config.usesNonExemptEncryption: false`), so App Store Connect doesn't ask the export-compliance question for this build |
| Privacy manifest | Tracking false, no tracking domains; 14 collected types, none for tracking (Search History, Device ID and Crash Data not linked); accessed APIs: UserDefaults, FileTimestamp, SystemBootTime, DiskSpace |
| Updates | `EXUpdates.bundle/fingerprint` = `c5f23b0f…`; URL `u.expo.dev/3b322e4a…`; channel header `production` |
| JS bundle (Hermes, 5.3 MB) | Production API origin present. The inlined Supabase anon key decodes to ref `ycxvdiklpefyhdclxyau`, role `anon`. The dev ref and `localhost` appear only as guard constants and the local-origin validator text. `sb_secret_`/`sb_publishable_` are supabase-js prefix checks, not keys. No Stripe or service-role key |
| Assets | App icon and `SplashScreen` storyboard present |

**Upload:**
- `npm run mobile:submit:production -- --id 85948f95-… --dry-run` passed every check.
- The submission then uploaded the binary to App Store Connect app `6839827459` (EAS submission `08d7e0d9-b2f5-4ef6-8cc4-6f783b57a3d6`).
- **Not submitted for App Review.** No OTA published.

## 7. Reviewer account and App Review notes (2027-01-01)

**Reviewer account:**
- The owner completed the reviewer account's age check on the web: stored outcome `adult`, Terms and Privacy `2027-01-01` accepted.
- The demo history was then seeded with the released tool, after its dry run and a rehearsal on a local restored copy of the Production backup: 10 workouts, 80 sets, 1 goal and 2 gym baselines, in one transaction.
- A read-only before/after hash, excluding the reviewer's own rows, shows every other account's rows and every table that isn't per-account unchanged (39 of 39 tables).
- A second dry run reports `seeded`. The plan is unchanged. Details are in `app-review.md` §2.
- The final notes are `app-review.md` §4, version A.
- **The block now runs to 2027-03-31** (see below).

**Build 7 on App Store Connect:**
- EAS submission `08d7e0d9` is finished.
- Processing, TestFlight groups and Beta App Review aren't visible from this machine. The App Store Connect key lives only on EAS.
- ~~Release B stays held until the owner confirms build 7 is available to testers.~~ Released, §9.

**Block extension (2027-01-01, after build 7 finished processing):**
- The reviewer's active block was extended from 8 to 18 weeks, so it ends 2027-03-31. The start date, the deload cadence (every 4th week; deloads in weeks 4, 8, 12 and 16), the sessions and the exercises are unchanged.
- **How:** the plan builder's `updateMesocycleDetails`, through a guarded operator script:
  1. a fresh backup, `gainpeak-prod-pre-extend-20270101T2215Z.dump` (39 tables);
  2. a dry run;
  3. a rehearsal on a local restored copy of that backup, deleted afterwards;
  4. Production.
- **Result:** every other account's rows and every table that isn't per-account are identical (39 of 39). The reviewer's rows are identical apart from the block's length (31 of 31 tables).
- **Check:** a read-only Today and Plan read on Production matches the pre-change read, apart from the block's length, end date and deload weeks.
- Details are in `app-review.md` §2 item 3. No history was reseeded or changed.

**Build 7 processing:** the owner reports build 7 has finished processing. The owner is handling external TestFlight distribution. The owner then confirmed external testers have it; Release B followed (§9).

## 8. Under-13 deletion audit finding

A completed deletion can lack its audit entry if the separate audit write fails. See `under-13-deletion.md` "Known gap" for the remediation. No Production change was made.

## 9. Release B — What's New (2027-01-01)

**Gate:** on 2027-01-01 the owner confirmed in App Store Connect that build 1.1.0 (7) shows green Testing in the external group "iOS GainPeak Beta", with seven testers.

**Release PR #576** (from `main`, squash-merged as **`30ec495f`**) changed only `entries.ts` and three unit tests. There was no code, migration, configuration, native build or OTA.
- **13 held notes published, re-dated to 2027-01-01:**
  - the nine GainPeak 2.0 notes (find any workout, kilograms, the rename, choose what friends see, profile and friends, clearer Free and Pro, every lift in History, the iPhone plan builder and Spotlight, add an exercise to any workout);
  - #460's two notes (longer card videos and Trim; fix a workout after you log it). #460 was closed as superseded;
  - the two launch-readiness notes (Report; Terms of Service and a quick age check).
- **Two of them open the What's New dialog once:** "Build your plan on iPhone, and the Progress Spotlight" and "Fix a workout after you log it", as their pitches decided. Accounts created from 2027-01-02 get no dialog.
- **Published history preserved:** `2026-12-24-help-and-guides` keeps its id and date, so `OVERLOAD_2_NOTE_ID` and the 2.0 invitation cutover (2026-12-24T00:00Z) are unchanged. Its interim "comes to iPhone with the next TestFlight build" words were corrected in place to A5 design §23's. No other published entry changed.
- **Wording decisions:**
  - The age-check note says "New accounts confirm at sign-up…", not "Everyone confirms once…". While enforcement is off, existing accounts aren't asked. Enforcement gets its own note when P1/P2 turn on.
  - No note adds "Testers can update in TestFlight.". Build 7 is the App Store candidate, and these notes will be read in the App Store build. A unit test now refuses "TestFlight" in these notes.
- **Checks:**
  - lint, typecheck and Prettier pass;
  - `npm test` passes: iPhone 1,885; web 5,898;
  - the release-notes integration tests pass (24);
  - the Vercel preview passed.
- **Production:** deployment `gainpeak-2qy8f4g0w` (commit `30ec495f`) is Ready and aliased to `gainpeak.app`, `www.gainpeak.app`, `www.overloadtraining.app` and `overloadtraining.app`. `GET /api/mobile/v1/release-notes` is live on both hosts and answers 401 without a token. The catalog it serves, read with the same code at `30ec495f`, is the 13 new entries, then `2026-12-24-help-and-guides`, then the earlier history (35 entries).
- **Not verified here:** What's New while signed in on the web and on build 7. There are no Production credentials on this machine. **Owner:** open What's New on build 7 and on the web.

**Sync:** #577 merged `main` into `staging` (merge commit `b1081c6e`). `entries.ts`, `invitation.ts` and the release-note tests resolved to `main`'s versions, so staging's provisional ids are gone. Staging's app and package code is now identical to `main`; only docs differ.
