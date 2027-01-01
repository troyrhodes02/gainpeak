# App Store "App Privacy" answers and native privacy readiness (GAIN-378)

> This is an owner guide.
>
> **Status (2026-12-31, second pass): publish App Privacy as configured.** The owner entered all 14 types with the five changes below. The Search History check the owner asked for found nothing to correct (see "Final verification"). **No further App Store Connect change is needed.**
>
> - **2026-12-25:** first written as a code-backed audit.
> - **2026-12-30:** reconciled with the build 1.1.0 (7) source (`c68aee06`, `b8152e8c`) and owner decision R-10. The owner then entered the 12 R-10 data types in App Store Connect, unpublished.
> - **2026-12-31:** final pass. Each open question (U-1 to U-5) was checked against the release-candidate source, the installed dependencies, the Production configuration and the vendors' own documentation. The result is **five changes** to the configured answers, listed first below.
>
> Apple's definition: "'Collect' refers to transmitting data off the device in a way that allows you and/or your third-party partners to access it for a period longer than what is necessary to service the transmitted request in real time." Personal data under privacy law "[is] considered linked to the user" ([App privacy details](https://developer.apple.com/app-store/app-privacy-details/), read 2026-12-31).

## Final verification (2026-12-31, second pass)

| Question | Finding | Evidence | Result |
|---|---|---|---|
| Can search terms in Vercel logs be tied to a person? | **Not by what is logged.** A log entry holds the method, path and search parameters, host, request id, user agent, region and client IP. Neither Vercel's runtime-log field list nor its log-drain schema includes request headers, so the bearer token and cookies aren't logged. No GainPeak log line writes an account id, email or name; every `console.*` in the API and data layers logs a fixed message or an error name. The only way to link one would be to match the IP and time against Supabase's sign-in records. That takes a deliberate join that GainPeak never does. | [Vercel runtime logs](https://vercel.com/docs/logs/runtime) fields; [drain schema](https://vercel.com/docs/drains/reference/logs) (`proxy.path` "Request path with query parameters", `proxy.clientIp`; no headers field); `grep console.` in `src/lib/api`, `src/app/api`, `src/lib/data/account.ts` | **"Not linked" is accurate. No correction.** It holds only while the practice holds. If you ever use request logs to look into a specific account, change Search History to **Linked**. |
| Vercel plan and log retention | Team plan **Pro**. **No Observability Plus** (the team's enabled items are `observabilityBase`, `includedAllocationUsd`, `flatRateCdnBase`, `vercelMarketplace`). **No log drains** (`/v1/drains` and `/v2/integrations/log-drains` both return none). | Vercel API, read-only, 2026-12-31 | Runtime logs are kept for **1 day**. Vercel's DPA covers Pro. |
| Supabase "write audit logs to the database" (Production) | Not accessible from here: no Supabase CLI or token, and Production isn't queried. | — | **Owner check R-1** below. It changes no answer, because Other Diagnostic Data is already declared as linked. |
| Resend open and click tracking | Not accessible: the Resend key is held in Supabase's SMTP settings and isn't read. | — | **Owner check R-3** below. It changes no answer. |
| Production Pro access versus the listing | Production has `OVERLOAD_FREE_PRO_PERIOD` set (`vercel env ls production`: present, type Config). The public pricing page on both `gainpeak.app` and `www.overloadtraining.app` renders "Pro is currently included for everyone at no charge" and "temporarily unavailable". That text renders only while `isFreeProPeriod()` is true (`src/lib/marketing/context.ts`), and checkout is off whenever it is (`src/lib/billing/config.ts`). `OVERLOAD_ELIGIBILITY_ENFORCEMENT` is not set on Production or Preview. | Vercel CLI (names only, no values read); public pages | **Matches the listing sentence.** If the period ends, update the listing first (`app-store-listing.md` §1). |
| iOS privacy manifest | Now declares the 14 collected data types with the same linkage and purposes, no tracking (`apps/mobile/app.config.ts` `COLLECTED_DATA_TYPES`, pinned by `tests/production-environment.test.ts`). Each type is something the app, or expo-updates inside it, actually sends. The constants were checked against published `.xcprivacy` files. Expo's config plugin merges them into `PrivacyInfo.xcprivacy` (`@expo/config-plugins` `PrivacyInfo.js`). | — | Xcode's privacy report for build 7 matches App Store Connect. |
| Privacy Policy | The three corrections are **applied** (see the last section). | `tests/unit/privacy-policy.test.tsx` | Published with the release. |

## Changes made to the configured answers (2026-12-31, done by the owner)

These five changes to the 12 R-10 types are now in App Store Connect, unpublished:

| # | Data type | Change | Purposes after the change | Linked | Tracking |
|---|---|---|---|---|---|
| 1 | **Contacts › Contacts** | **Add** | App Functionality | Yes | No |
| 2 | **Search History** | **Add** | App Functionality | No | No |
| 3 | **Fitness** | **Add the Analytics purpose** | App Functionality, Analytics | Yes (unchanged) | No |
| 4 | **User ID** | **Add the Analytics purpose** | App Functionality, Analytics | Yes (unchanged) | No |
| 5 | **Other Data Types** | **Add the Analytics purpose** | App Functionality, Analytics | Yes (unchanged) | No |

- **Device ID** and **Crash Data** are now confirmed by Expo's own guidance. Keep them exactly as configured: Device ID is App Functionality and Analytics, Crash Data is App Functionality, both not linked and no tracking.
- **Photos or Videos** stays declared, for feedback screenshots only. **Audio Data** stays unselected.

Why each change is needed is set out under "Evidence for the 2026-12-31 decisions" below.

## Screen 1: "Do you or your third-party partners collect data from this app?"

**Yes.**

## Screen 2: data types to select (14)

| Category | Select |
|---|---|
| Contact Info | **Name**, **Email Address** |
| Health & Fitness | **Fitness** |
| User Content | **Photos or Videos**, **Customer Support**, **Other User Content** |
| Contacts | **Contacts** (new, 2026-12-31) |
| Search History | **Search History** (new, 2026-12-31) |
| Identifiers | **User ID**, **Device ID** |
| Usage Data | **Product Interaction** |
| Diagnostics | **Crash Data**, **Other Diagnostic Data** |
| Other Data | **Other Data Types** |

**Leave unselected (not collected):**
- Phone Number, Physical Address, Other User Contact Info
- Health
- Payment Info, Credit Info, Other Financial Info, Purchase History
- Precise Location, Coarse Location
- Sensitive Info
- Emails or Text Messages, Audio Data, Gameplay Content
- Browsing History
- Advertising Data, Other Usage Data, Performance Data
- Environment Scanning, Hands, Head, and the other Surroundings and Body types

## Screen 3: for each selected type

**Tracking: No for every type.** The app has no advertising, attribution, analytics or crash-reporting SDK and no ATT prompt. Every bundled privacy manifest says `NSPrivacyTracking: false`. Expo says of its update requests: "It does not combine this data with data from other apps, use it for advertising, or share it with data brokers."

| Data type | Purposes | Linked to the user |
|---|---|---|
| Name | App Functionality | Yes |
| Email Address | App Functionality | Yes |
| Fitness | App Functionality, **Analytics** | Yes |
| Photos or Videos | App Functionality | Yes |
| Customer Support | App Functionality | Yes |
| Other User Content | App Functionality | Yes |
| Contacts | App Functionality | Yes |
| Search History | App Functionality | No |
| User ID | App Functionality, **Analytics** | Yes |
| Device ID | App Functionality, Analytics | No |
| Product Interaction | App Functionality, Analytics | Yes |
| Crash Data | App Functionality | No |
| Other Diagnostic Data | App Functionality | Yes |
| Other Data Types | App Functionality, **Analytics** | Yes |

## Evidence for the 2026-12-31 decisions

### Device ID (U-1: resolved, keep as configured)

**What leaves the device.**
- `expo-updates` 58.0.22 sends `EAS-Client-ID` with every update check and asset download (`node_modules/expo-updates/ios/EXUpdates/AppLoader/FileDownloader.swift` L464, L481).
- The ID is `UUID().uuidString`, stored once per install in `UserDefaults` under `expo.eas-client-id` (`node_modules/expo-eas-client/ios/EASClient/EASClientID.swift` L7–12, L34–42). It is not the IDFV and not the advertising identifier. Neither package reads either.
- Expo: "It is not derived from any hardware or account identifier … It changes when the app's data is cleared or when the app is reinstalled" ([EAS client ID](https://docs.expo.dev/eas/observe/reference/client-id/)).

**What Expo keeps.** "Expo Update stores the client ID and the IP address with each request record, including the failed update IDs when the request carries them. It uses the records to count installations and failed installs per update for the over-the-air updates pages on the Expo dashboard and to measure usage" ([Store privacy declarations](https://docs.expo.dev/eas-update/store-privacy-declarations/), modified 2026-12-04).

**Expo's answer for App Store Connect** (same page): **Identifiers › Device ID**, purposes App Functionality and Analytics, not linked, not tracking. "The data is not linked to the user because the client ID is random and does not come from an account or hardware identifier … If your app sends the client ID to your own backend alongside a user account … declare it as linked."

**GainPeak never sends it to its own backend.** `apps/mobile/src` never references `expo-eas-client`. It calls no `setExtraParamAsync` and no request-header override, and `app.config.ts` sets only the update `url` and `checkAutomatically`. So **not linked** is correct.

**Expo's role.** Expo "become[s] a data processor because we process end-user data on behalf of the developer" ([Privacy explained](https://expo.dev/privacy-explained)).

### Crash Data (U-1: resolved, keep as configured)

**What is collected.**
- After a fatal launch error, `expo-updates` writes the error text to `expo-error.log` (`ErrorRecovery.swift` L76, L131, L136).
- It sends that text once, as `Expo-Fatal-Error`, on the next update check. The text is truncated to 1,024 characters (`FileDownloader.swift` L485–490), and the file is then deleted (`consumeErrorLog`, L355–368).
- It also sends `Expo-Recent-Failed-Update-IDs`, at most five IDs (`UpdatesDatabase.swift` L466).
- For a JavaScript crash, the text is the error's message. GainPeak's error messages never include names, emails or training values (CLAUDE.md, Personal data).

**Retention and access.** "The launch error text is kept only in raw request logs, which Expo deletes after three days." The failed-update IDs are kept with the request records, and they feed the failed-install counts on the Expo dashboard. That access lasts longer than the request, so this is **collected**.

**Expo's answer:** **Diagnostics › Crash Data**, App Functionality, not linked, not tracking.

**Not GainPeak's to declare.** Crash reports Apple collects (TestFlight feedback, App Store crash logs): "You are not responsible for disclosing data collected by Apple." The app has no other crash SDK.

### Photos or Videos and Audio Data (resolved, keep as configured)

**Uploaded, so collected: Photos or Videos.**
- Feedback screenshots only. The image the user picks is re-encoded to JPEG and uploaded in the one multipart request in the app (`apps/mobile/src/api/account.ts` `feedbackFormData`; `grep FormData apps/mobile/src` finds nothing else).
- It is stored in the private `feedback-screenshots` bucket and tied to the account. So it is **linked**.
- Apple's optional-disclosure exception for feedback forms needs every one of its criteria, including that "the user's name or account name is prominently displayed in the submission form". GainPeak's feedback form shows no name. **Declare it.**

**Processed on the device, so not collected.**
- Progress-card photos and videos are composed on the device and shared through the iOS share sheet by the user. They are never uploaded (`src/cards/card-media.ts`, `card-share.ts`, `CardCanvas.tsx`).
- Apple: "Data that is processed only on device is not 'collected'."

**Audio Data: not collected.**
- The camera asks for the microphone when the user records a video, and that recording stays on the device.
- The card video is silent: "Video only: card videos are silent (no audio track is copied)" (`modules/overload-card-video/ios/CardVideoComposer.swift` L173). Card playback is muted (`src/cards/CardVideoLayer.tsx` L37).
- No audio is ever uploaded.

### Fitness, User ID and Other Data Types: add Analytics (U-4: resolved)

**What the admin overview reads.** `getAdminOverview` (`apps/web/src/lib/data/admin/metrics.ts` L24–46) reads, for every account:
- the account id;
- the sign-up time **and time zone** (to place each sign-up on its calendar day);
- the status and the last-active date;
- whether the account has **at least one plan (Mesocycle)** and **at least one logged set**.

It turns these into adoption and audience counts: sign-ups per day, active accounts, "with a plan", "logged a workout".

**Why that is Analytics.** Apple defines Analytics as "Using data to evaluate user behavior, including to understand the effectiveness of existing product features, plan new features, or measure audience size or characteristics."

**So these purposes apply:**
- **Fitness:** whether an account has logged a set or built a plan. Plans are training data, so they count as Fitness here, not Other User Content.
- **User ID:** distinct accounts are counted.
- **Other Data Types:** the time zone.
- **Product Interaction:** already declared with Analytics.

Nothing else from those tables reaches the metrics. The admin gate refuses any other question, so no weight, rep or exercise is involved. Each purpose is still a real use, so it must be declared.

The retired `signupCampaign` field is also read, but the app never writes it.

### Contacts (new: declare)

**Apple's definition.** "Contacts: Such as a list of contacts in the user's phone, address book, **or social graph**."

**What GainPeak stores.** Each account's friendships (requests and accepted friends) and blocks, stored server-side (`friendships`, `user_blocks`; read only through `src/lib/data/social-access.ts`). This is the account's social graph inside GainPeak. Apple's definition names a social graph explicitly, so it is Contacts, not only Other User Content.

**Purposes and linkage.**
- **App Functionality:** friend requests, blocking, direct invitations and the friends showcase.
- **Linked:** yes.
- No analytics: the admin metrics don't count friendships.

**Not involved.** The app never reads the device address book. It has no Contacts framework and no permission string.

### Search History (U-3: resolved, declare)

**What is searched.** People search and exercise-library search send the query in the URL: `GET /api/mobile/v1/people?q=…` (`apps/mobile/src/api/social.ts` `usePeopleSearch`) and `GET /exercises?q=…` (`src/api/resources.ts`). The application doesn't store queries. The people-search throttle keys on a hash of the account id.

**Where it is kept anyway.** Vercel's runtime logs record each function request's "Search Params" ("Search parameters of the request path") along with the path, user agent and region ([Runtime logs](https://vercel.com/docs/logs/runtime)). Retention is 1 hour on Hobby, 1 day on Pro, and 30 days with Observability Plus. Readable logs kept beyond the request are "collected" under Apple's definition. Apple: "if data is sent to your servers then immediately discarded after servicing the request, you do not need to disclose this". A log is not immediately discarded.

**Purposes and linkage.**
- **App Functionality:** ensuring server up-time and debugging.
- **Not linked:** the logs carry no account id, because the bearer token is a header and isn't logged. GainPeak never joins them to accounts. This follows the same reasoning as Expo's not-linked request records.
- If you prefer to answer "No" in a later release, move the query out of the URL (a POST body). Installed builds keep sending GET queries, though, so the declaration stays needed while they're in use.
- **Second-pass verification:** see "Final verification" at the top. Nothing in a log entry identifies the account, and the retention is 1 day on the Pro plan, with no drains.

### Other Diagnostic Data (U-2: resolved, keep linked)

**What is stored, and where.**
- **Supabase Auth** keeps an `ip` and `user_agent` per session in `auth.sessions`, keyed to the user, until sign-out ([Sessions](https://supabase.com/docs/guides/auth/sessions); `supabase/auth` migration `20231027141322`).
- The **Supabase Auth audit log** stores `user_id` and `user_agent` ([Audit logs](https://supabase.com/docs/guides/auth/audit-logs)). Its log retention is 24 hours on Free and 7 days on Pro ([Pricing](https://supabase.com/pricing)).
- **Cloudflare Turnstile**, in the sign-up and password-reset web view, collects "client IP address, TLS Fingerprint, User-Agent Header" "solely to detect and block bots" ([Turnstile privacy](https://www.cloudflare.com/turnstile-privacy-policy/)). Apple: "Data collected via web traffic must be declared."
- **Vercel** request logs hold the path, user agent and client IP (the log-drain schema includes `proxy.clientIp`).

**Purposes and linkage.** App Functionality (security, fraud prevention, up-time). **Linked:** yes, because the Supabase session rows tie the IP address and user agent to the account.

### Unchanged types (evidence as before)

| Apple type | What | Evidence |
|---|---|---|
| Name | First and last name at sign-up and in Profile; optional display name | `prisma/schema.prisma` Profile; `apps/mobile/src/app/(auth)/sign-up.tsx` |
| Email Address | Sign-in, sign-up and password reset (Supabase Auth); account emails through Resend, which keeps email data for 30 days ([Resend limits](https://resend.com/docs/knowledge-base/account-quotas-and-limits)) | `apps/mobile/src/auth/supabase.ts`; `api/mobile/v1/accounts`, `password-reset` |
| Fitness | Workouts, exercises, sets (weight, reps, RIR), cardio type and duration, goals, plans and sessions, gym baselines, missed-day choices | LoggedSession, LoggedExercise, LoggedSet, CardioLog, Goal, Mesocycle, Session, GymExerciseBaseline |
| Customer Support | Feedback category and message. Emails to support@gainpeak.app go through the user's own mail app | Feedback model; `api/mobile/v1/feedback` |
| Other User Content | Custom exercises, favorites, gym names and typed locations, display name and bio, shares and invitations, showcase choices, content reports (reason and optional note) | schema |
| User ID | Account UUID, username | Profile |
| Product Interaction | Last-active date, for the admin active-user counts; tour progress; last release note seen | `apps/web/src/lib/data/account.ts` `touchLastActive`; `lib/admin/overview.ts`; TourProgress, ReleaseSeen |
| Other Data Types | Time zone, appearance, lb/kg unit, account status. **Build 7:** age-eligibility result (adult / minor / under 13), the guardian-permission acknowledgment time, Terms and Privacy acceptance versions and times. **The date of birth is not collected:** it is checked and discarded, never stored | Profile columns; `migration-proposal.md` |

**Still not collected:**

| Apple type | Why not | Evidence |
|---|---|---|
| Financial Info, Purchase History | The app sells nothing and has no Stripe code. Web billing is off while Pro is included at no charge | grep of `apps/mobile` (no stripe, purchase or StoreKit) |
| Location | No location API. The device time zone isn't location. Neither GainPeak nor its processors derive a location it uses | `apps/mobile/package.json` (no expo-location) |
| Health | No HealthKit or medical data | — |
| Browsing History | The only web views are the Turnstile check and the local card canvas; the user can't browse | — |
| Sensitive Info | No biometric data. Face ID is off (`faceIDPermission: false`) | — |
| Performance Data | No launch-time, hang or energy measurement leaves the device | — |

**Not collection:**
- Abuse-prevention counters are SHA-256 hashes of the IP address or account id.
- The app-version header is checked and never stored.
- The export file is built and shared by the user.
- Share-sheet actions stay with iOS.

## Native submission readiness

**Info.plist usage strings for Production** (from `apps/mobile/app.config.ts` `productionConfig` and its plugins):

| Key | Used? | Accurate? |
|---|---|---|
| NSCameraUsageDescription: "GainPeak uses the camera only when you take a photo or video for a progress card." | Yes | Yes |
| NSMicrophoneUsageDescription: "The camera asks for the microphone when you record a video. GainPeak makes card videos without sound." | Yes, when the camera records video | Yes |
| NSPhotoLibraryUsageDescription | Only a permission-status read after a picker failure; the system picker needs none | Accurate |
| NSPhotoLibraryAddUsageDescription | Yes (Save Image / Save Video) | Yes |
| NSFaceIDUsageDescription | No | **Removed for build 7** (`faceIDPermission: false`, #557) |
| Dev-launcher local-network keys | Removed from Release builds by the dev launcher's build phase | Check in the `.ipa` |

**Privacy manifest.**
- **Done for build 7 (R-8, #557):** the Production config declares `ios.privacyManifests` explicitly:
  - UserDefaults CA92.1;
  - FileTimestamp C617.1 / 0A2A.1 / 3B52.1;
  - SystemBootTime 35F9.1;
  - DiskSpace E174.1 / 85F4.1;
  - `NSPrivacyTracking: false` and no tracking domains.

  `tests/production-environment.test.ts` pins it.
- **Collected data types (done 2026-12-31):** `expo-updates` 58 ships no privacy manifest; the one declaring Device ID and Crash Data arrived in 59.0.0. So the app manifest now declares both for it, along with the app's own 12 types: `NSPrivacyCollectedDataTypes`, 14 entries. Xcode's privacy report for build 7 will list them. After building, confirm that `PrivacyInfo.xcprivacy` in the `.ipa` contains them.

**After building, inspect the `.ipa`:**
- `PrivacyInfo.xcprivacy` is present with the categories above;
- there is no `NSFaceIDUsageDescription`;
- there are no dev-launcher keys;
- the bundle id is `app.overloadtraining`;
- the Production API and Supabase values are present, and no secret is bundled.

## Remaining uncertainties for the owner

None of these changes the answers above.

- **R-1. Supabase audit log in the database (owner check; read-only).**
  - In the Supabase dashboard for `gainpeak-prod`, open **SQL Editor** and run:

    ```sql
    select count(*), max(created_at) from auth.audit_log_entries where created_at > now() - interval '7 days';
    ```
  - A non-zero count means the audit log is written to the database. The rows then stay until deleted, which is consistent with the Privacy Policy's "security log of sign-in events".
  - Zero means it goes only to Supabase's logs: 7 days on Pro.
  - Either way, no App Privacy change is needed.
- **R-2. Vercel plan. Verified:** Pro, no Observability Plus and no log drains, so runtime logs are kept for 1 day. If you ever add Observability Plus or a drain, search terms are kept longer. The answer stays the same, but update this note.
- **R-3. Resend open and click tracking (owner check).**
  - Resend dashboard → **Domains** → `gainpeak.app` → **Configuration**. **Open tracking** and **Click tracking** should both be **off**.
  - Auth emails carry one-time links. Click tracking would rewrite them through Resend and record the recipient's IP address and device.
  - If either is on, turn it off. No App Privacy change is needed.
- **R-4. Expo retention.** Expo states three days for the launch error text. For the request records (client ID, IP address, failed update IDs) it says only "as long as reasonably necessary". The answers already treat them as collected.

## Privacy Policy consistency (applied 2026-12-31 at the owner's request)

The `/privacy` draft on staging (`apps/web/src/app/(marketing)/privacy/page.tsx`) is published with the release. It already covered friends and blocks, Expo's install identifier and IP address, and the Supabase sign-in events.

- **Applied:** the three corrections below, as worded. Each repeats a verified fact. None adds a new promise, right or legal term.
- **Pinned** by `tests/unit/privacy-policy.test.tsx`.

| Where | Now | Proposed |
|---|---|---|
| Providers › Expo | "The request includes the app's platform and version details, a random identifier for this installation of the app, and your IP address. It doesn't include your account." | Add: "If the app failed to start, the next request also includes the error message (up to 1,024 characters) and the IDs of updates that failed. Expo uses these requests to count installations and failed updates, and deletes the error message after three days." |
| Providers › Vercel | "… IP address, browser or device type, the page requested, and the time …" | "… IP address, browser or device type, the page requested (including any search terms in it, such as a username or exercise you search for), and the time …" |
| What we don't collect | "We don't add advertising, analytics, or crash-reporting tools to the website or the app" | Keep, and add: "The app's update system reports a launch failure to Expo, as described under Expo above." Then: "The iPhone app doesn't use your location, your phone's contacts, or Apple Health …" |

`PRIVACY_VERSION` stays the publication date: the policy hasn't been published since the last version, so this is the same version.
