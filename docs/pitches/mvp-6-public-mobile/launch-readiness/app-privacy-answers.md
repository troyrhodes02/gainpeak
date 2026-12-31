# App Store "App Privacy" answers and native privacy readiness (GAIN-378)

> This is an owner guide. **Nothing has been submitted.** It is a code-backed audit, first written on 2026-12-25. On 2026-12-30 it was **reconciled with the final implementation** on staging (`c68aee06` and `b8152e8c`, the build 1.1.0 (7) source) and with owner decision R-10. The † rows are now implemented. Apple's definition: data is **collected** when it is sent off the device in a way that you or your partners can access for longer than it takes to handle the request in real time.
>
> **Final answers to enter (R-10):** everything in Screen 2 is selected, including Device ID and Crash Data. Tracking is **No** for every type. Use the purposes and linkage in Screen 3. Product Interaction includes Analytics (R-10). For Fitness, App Functionality alone is the recommended answer, because no fitness value reaches the metrics; add Analytics only if you prefer the cautious answer (U-4).

## Screen 1: "Do you or your third-party partners collect data from this app?"

**Yes.**

## Screen 2: data types to select

| Category | Select | Status |
|---|---|---|
| Contact Info | **Name**, **Email Address** | required |
| Health & Fitness | **Fitness** | required |
| User Content | **Photos or Videos**, **Customer Support**, **Other User Content** | required |
| Identifiers | **User ID** | required |
| Identifiers | **Device ID** | **declare (R-10)**: Expo update check, see U-1 |
| Usage Data | **Product Interaction** | required |
| Diagnostics | **Other Diagnostic Data** | required |
| Diagnostics | **Crash Data** | **declare (R-10)**: Expo update check, see U-1 |
| Other Data | **Other Data Types** | required (age-check outcome, acceptance records, settings) |

**Leave unselected (not collected):**
- Phone Number, Physical Address, Other User Contact Info
- Health
- Financial Info
- Precise Location, Coarse Location
- Sensitive Info
- Contacts
- Emails or Text Messages, Audio Data, Gameplay Content
- Browsing History, Search History
- Purchase History
- Advertising Data, Other Usage Data, Performance Data
- Surroundings, Body

## Screen 3: for each selected type

**Tracking: No for every type.** The app has no advertising, attribution, analytics or crash-reporting SDK, no ATT prompt, and every bundled privacy manifest says `NSPrivacyTracking: false`.

| Data type | Purposes | Linked to the user |
|---|---|---|
| Name | App Functionality | Yes |
| Email Address | App Functionality | Yes |
| Fitness | App Functionality (adding Analytics is the cautious choice; see below) | Yes |
| Photos or Videos | App Functionality | Yes |
| Customer Support | App Functionality | Yes |
| Other User Content | App Functionality | Yes |
| User ID | App Functionality | Yes |
| Product Interaction | App Functionality, **Analytics** | Yes |
| Other Diagnostic Data | App Functionality | **Yes** |
| Device ID | App Functionality, Analytics | No |
| Crash Data | App Functionality | No |
| Other Data Types† | App Functionality | Yes |

**Fitness and Analytics.** The admin overview counts how many accounts have a plan or a logged set (`apps/web/src/lib/data/admin/metrics.ts`). That is a yes/no derived from fitness data, used to measure adoption. App Functionality alone is defensible, because no fitness value reaches the metrics. Adding Analytics is the cautious answer. This is your choice (U-4).

## Evidence by data type

| Apple type | Collected? | What | Evidence |
|---|---|---|---|
| Name | Yes | First and last name at sign-up and in Profile; optional display name | `prisma/schema.prisma` Profile; `apps/mobile/src/app/(auth)/sign-up.tsx` |
| Email Address | Yes | Sign-in, sign-up and password reset (Supabase Auth); account emails through Resend | `apps/mobile/src/auth/supabase.ts`; `api/mobile/v1/accounts`, `password-reset` |
| Fitness | Yes | Workouts, exercises, sets (weight, reps, RIR), cardio type and duration, goals, plans, gym baselines, missed-day choices: "fitness and exercise data" | LoggedSession, LoggedExercise, LoggedSet, CardioLog, Goal, Mesocycle, GymExerciseBaseline |
| Photos or Videos | Yes | **Feedback screenshots only:** the image the user picks, re-encoded to JPEG, uploaded to the private `feedback-screenshots` bucket. Progress-card photos and videos are processed on the device and never uploaded, so they are **not** collected. | `apps/mobile/src/account/ScreenshotAttachment.tsx`; `src/api/account.ts` (the only `FormData` upload); `apps/web/src/lib/feedback/screenshots.ts`. Cards: `src/cards/card-media.ts`, `card-share.ts`, local `CardCanvas.tsx` |
| Customer Support | Yes | Feedback category and message. Emails to support@gainpeak.app go through the user's own mail app. | Feedback model; `api/mobile/v1/feedback` |
| Other User Content | Yes | Plans and sessions, custom exercises, favorites, gym names and typed locations, display name and bio, shares and invitations, friends and blocks, showcase choices; **† content reports** (reason and optional note) | schema |
| User ID | Yes | Account UUID, username | Profile |
| Device ID | Recommended | The random per-install `EAS-Client-ID` that expo-updates sends to Expo with each update check, plus the IP address. Never the account. The app reads no IDFV or IDFA. | `node_modules/expo-updates/ios/EXUpdates/AppLoader/FileDownloader.swift` |
| Product Interaction | Yes | Last-active date, used for the admin active-user counts; tour progress; last release note seen | `apps/web/src/lib/data/account.ts` `touchLastActive`; `lib/admin/overview.ts`; TourProgress, ReleaseSeen |
| Other Diagnostic Data | Yes, linked | Supabase Auth's sign-in event log (IP address, device or browser type, tied to the account); Cloudflare Turnstile signals in the sign-up and reset web view; Vercel request logs | `/privacy` provider list; `apps/mobile/src/ui/BotChallenge.tsx` |
| Crash Data | Recommended | After a fatal launch error, expo-updates sends the error text (up to 1,024 characters) with the next update check. Crash reports that Apple collects (TestFlight, App Store) are not yours to declare. | `expo-updates/.../FileDownloader.swift`, `ErrorRecovery.swift` |
| Other Data Types | Yes† | Time zone, appearance, lb/kg unit, account status. **Build 7:** age-eligibility result (adult / minor / under 13), the guardian-permission acknowledgment time, Terms and Privacy acceptance versions and times. **The date of birth is not collected:** it is checked and discarded, never stored. | Profile columns; `migration-proposal.md` |
| Search History | **No** | People and library searches are sent as queries and not stored. The people-search throttle keys on a hash of the account id. | `lib/social/profiles.ts`; `social-access.ts` `searchPeople` |
| Financial Info, Purchase History | **No** | The app sells nothing and has no Stripe code. Web billing is off in Production (Pro is included at no charge). | grep of `apps/mobile` (no stripe, purchase or StoreKit) |
| Location | **No** | No location API. The device time zone is not location. | `apps/mobile/package.json` (no expo-location) |
| Audio Data | **No** | The camera asks for the microphone for video, but the recording stays on the device and card videos have no sound | `card-media.ts`; `app.config.ts` purpose strings |
| Health, Contacts, Browsing History, Sensitive Info | **No** | No HealthKit, no address book, no browsing (the only web views are the Turnstile check and the local card canvas), no biometric data | — |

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
- `app.config.ts` has no `ios.privacyManifests`. The app-level `PrivacyInfo.xcprivacy` is produced by React Native's CocoaPods aggregation, with each pod's own privacy bundle on top. The local aggregate declares:
  - UserDefaults CA92.1
  - FileTimestamp C617.1
  - SystemBootTime 35F9.1
  - tracking false
- expo-file-system's DiskSpace reasons (E174.1, 85F4.1) come only from its own bundle.
- expo-updates and expo-video use UserDefaults and file timestamps without their own manifest, but the app-level entries cover them.
- The project's own `overload-card-video` module uses no required-reason API.
- Builds (3)–(6) were accepted with this setup.
- **Done for build 7 (R-8, #557):** the Production config in `apps/mobile/app.config.ts` declares `ios.privacyManifests` explicitly:
  - UserDefaults CA92.1;
  - FileTimestamp C617.1 / 0A2A.1 / 3B52.1;
  - SystemBootTime 35F9.1;
  - DiskSpace E174.1 / 85F4.1;
  - `NSPrivacyTracking: false` and no tracking domains.

  `expo-secure-store` is listed with `faceIDPermission: false`, so `NSFaceIDUsageDescription` is gone. `tests/production-environment.test.ts` pins both. The staging dev build keeps its current config until its next native build, so its runtime is unchanged.

**After building, inspect the `.ipa`:**
- `PrivacyInfo.xcprivacy` is present with the categories above;
- there is no `NSFaceIDUsageDescription`;
- there are no dev-launcher keys;
- the bundle id is `app.overloadtraining`;
- the Production API and Supabase values are present, and no secret is bundled.

## Uncertainties for the owner

- **U-1. Expo retention.** Whether Expo keeps the update-check install id, IP address and fatal-error header, and shows them in update insights. This decides Device ID and Crash Data. Declaring both as "not linked" is the cautious answer.
- **U-2. Supabase Auth logs.** The stored fields and retention are taken from the policy and Supabase's documented behavior, not from code. This is why Other Diagnostic Data is "linked".
- **U-3. Vercel request logs.** These may hold query strings for a limited time. Recommended answer: Search History "No", because nothing is stored beyond request handling.
- **U-4. Your choices:**
  - Analytics on Fitness.
  - Other Data Types before build 7.
  - Gym location: recommended as Other User Content, not Physical Address.
- **U-5. Earlier answers.** The answers drafted for OVE-265 marked Other Diagnostic Data "not linked" and Product Interaction "App Functionality" only. Both change as above.
