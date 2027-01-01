# Apple reviewer access, App Review notes, and rejection-risk audit (GAIN-380)

> No credential appears in this document. The reviewer password lives only in the owner's local file `~/.overload-prod/apple-review.txt` (mode 600), and it is pasted into App Store Connect by the owner.

## 1. Why reviewer sign-in "failed" during the Production check, and the current state

- **Cause:** the GAIN-375 smoke-test script, not the account. The credential file holds `EMAIL=` and `PASSWORD=` lines. The script split the file into lines without removing those prefixes, so it sent `EMAIL=…`/`PASSWORD=…` as the credentials and Supabase answered 400.
- **Verified 2026-12-25 (read-only database check, plus one sign-in and sign-out with the prefixes stripped):**
  - sign-in returned **200**, sign-out 204;
  - the auth user is confirmed, not banned, not deleted, has one identity, and its email matches the file;
  - the password hasn't changed since the file was written;
  - the profile `apple_reviewer` is `active`, time zone America/Los_Angeles;
  - one active block ("Apple Review — Strength Basics": Upper Body Friday, Lower Body Monday);
  - **no logged workouts**;
  - the 14-day trial ended 2026-12-11, and Pro comes from the current no-charge Pro period.
- **No reset is needed.** If you ever want one, follow §3. Never add a bypass or a fixed password.

## 2. Reviewer account state (ready, 2027-01-01)

1. **Eligibility and acceptance: done by the owner 2027-01-01** on the web. The stored outcome is `adult`; Terms and Privacy `2027-01-01` are accepted (client `web`). The reviewer lands straight in the app.
2. **Sample history: seeded 2027-01-01** with the released operator tool (`scripts/operator/reviewer-demo/`, from `main` `930b82d6`), after a dry run and a rehearsal on a local restored copy of the Production backup:
   - **Target:** the one named account, matched by email and user id, with `--production` and the Production ref.
   - **Created in one transaction:** 10 completed workouts and 80 sets, written through the app's own write functions. They cover every Upper Body (Friday) and Lower Body (Monday) from 2026-11-27 to 2026-12-28. Also one goal (Barbell Squat 125 lb × 10) and two gym baselines from normal logging. The existing gym "Main Gym" was reused. The plan is unchanged.
   - **Isolation:** every other account's rows, and every table that isn't per-account, are byte-identical before and after (39 of 39 tables).
   - **Idempotent:** a second dry run reports `seeded`.
   - **What the reviewer sees**, from `getTodayView` on the rehearsal copy, which is identical data:
     - Today: "Upper Body is up" (week 6), with "Stay at 105 lb today" (Bench) and "Stay at 40 lb today" (Seated Dumbbell Press), each with its "Last time" evidence;
     - the Spotlight: a new best Barbell Squat set, estimated 1RM 140 lb, up 13 lb since Nov 30;
     - the goal at 84%;
     - four recent workouts.
   - **Calls are holds.** The history alternates full and short sessions, and the rule needs two full sessions in a row before progress. After the reviewer logs a full workout, the summary says so: "Stay at 105 lb next time — 10 on every set last time; progress needs 2 sessions running". Nothing is invented.
   - **Timing:**
     - Today's Upper Body (2027-01-01) is left for the reviewer. Each scheduled day that passes unlogged before review shows the normal missed-day prompt (Log it late, Shift the week, Skip it). The notes tell the reviewer any choice is fine.
     - **The block runs to 2027-03-31** (extended 2027-01-01, below). Scheduled deload weeks: 2027-01-14 to 01-20, 02-11 to 02-17 and 03-11 to 03-17. In a deload week Today shows the reduced deload loads instead of the hold calls. That is the planned behaviour, not an error.
     - If review could run past 2027-03-31, extend the block again the same way. Never by reseeding.
3. **Block extended to 2027-03-31 (2027-01-01).**
   - **How:** the plan builder's own write function, `updateMesocycleDetails` (the function behind the web Block details form and the mobile plan-builder API), through a guarded operator script. It was a dry run first, then a rehearsal on a local restored copy of a fresh Production backup, then Production.
   - **Target:** the one named account, matched by email and user id, and its one active block "Apple Review — Strength Basics", matched by id, with `--production` and the Production ref.
   - **Change:** the length went from 8 to 18 weeks. The start date (2026-11-26), the deload cadence (every 4th week), the name, both sessions, their exercises, sets and rep ranges are unchanged. Keeping the cadence keeps every past week's deload status, so every computed call for the seeded history is unchanged.
   - **Schedule:** weeks 1–18, 2026-11-26 to 2027-03-31. Deload weeks 4, 8, 12 and 16; weeks 17 and 18 are normal training weeks.
   - **History untouched:** 10 workouts, 80 sets, the goal, both gym baselines, no missed-day resolutions or schedule moves.
   - **Isolation:** a read-only before/after hash shows every other account's rows and every table that isn't per-account identical (39 of 39). The reviewer's own rows are identical in every table (31 of 31), apart from the block row's length and its `updated_at`.
   - **Verified on Production with a read-only connection:** Today and Plan are identical to before the change, apart from the block's length, end date and deload-week list. Today still says "Upper Body is up" (week 6 of 18), with "Stay at 105 lb today" and "Stay at 40 lb today" and their "Last time" evidence, the goal at 84%, the Squat Spotlight, and the four recent workouts.
   - **Later dates, checked on the rehearsal copy with a shifted clock:**
     - Fri 2027-01-15 (week 8, deload): Bench 90 lb and Seated Dumbbell Press 35 lb deload loads.
     - Fri 2027-01-22 (week 9; before the extension the block would have ended): "Upper Body is up", with the same hold calls.
     - Fri 2027-02-12 (week 12): deload loads.
     - Fri 2027-03-26 (week 18): the hold calls.
     - Fri 2027-04-02: the block has ended.
   - **Missed-day prompt:** on every later date, Today shows the oldest unlogged scheduled day as a missed-day prompt, with today's workout still available below it. This is the app's normal behaviour, covered by the notes.

## 3. Owner-controlled credential reset (only if ever needed)

1. In the Supabase dashboard for `gainpeak-prod`: Authentication → Users → find the reviewer email → **Reset password** (sends the recovery email to the `+apple-review` alias, which reaches your inbox), **or** "Update user" → set a new password you generate in your password manager.
2. Store the password only in your password manager and in `~/.overload-prod/apple-review.txt` (`EMAIL=` and `PASSWORD=` lines, `chmod 600`).
3. Paste it into App Store Connect → App Review Information → Sign-in required.
4. Never put it in Git, Linear, a chat or a log.

## 4. Final App Review notes (copy-ready; paste into App Store Connect → App Review Information → Notes)

**Final 2027-01-01.** Checked against build 1.1.0 (7) (EAS `85948f95`, uploaded) and Production `main` `930b82d6`, with the demo account seeded and verified (§2). **Use version A.** Version B is kept only in case the history is ever removed. The demo account's email and password go only in the Sign-in fields, never in these notes.

**Version A:**

> GainPeak is a strength-training tracker. Lifters build their own training plan, log each workout set by set, and see a per-lift call (progress, hold or deload) computed by fixed rules from their own logged sets and the rep range in their plan. Each call shows its reason. It is not a coach, uses no AI for these calls, and never generates programs.
>
> **Sign-in:** use the demo account in the Sign-in fields. It has already completed the age check. New accounts confirm their date of birth and accept the Terms of Service and Privacy Policy at sign-up. GainPeak requires users to be 13 or older, and users under 18 confirm a parent's or guardian's permission. The date of birth is used only for that check and isn't stored. To see this flow, create a new account from the sign-up screen.
>
> **What to try:**
> - The demo account has five weeks of sample workouts (Upper Body on Fridays, Lower Body on Mondays). History shows them, and each exercise's page shows its next-time call, records and trend. Goals has one goal.
> - Today shows the planned workout when one is scheduled: start it, log a set (weight, reps, optional effort rating), and finish to see next-time calls. On a rest day, Today offers to train another day's workout or a Wing-It workout.
> - If a scheduled day has passed without a workout, Today asks whether to log it late, shift the week, or skip it. Any choice is fine, and today's workout stays available below the question.
> - Some weeks of the plan are planned deload weeks. In those weeks Today suggests lighter weights for every lift.
> - Plan shows the training block.
>
> **Pro and billing:** Pro features are currently included for every account at no charge. The app contains no purchases, no subscription offers and no links to buy anything.
>
> **User-generated content (Guideline 1.2):**
> - What users share: a profile (username, optional display name and bio), friends, and workout templates or blocks shared with people they choose. There is no feed, chat or messaging, and profiles are private by default.
> - Filtering: usernames, display names, bios and shared names are checked against a list of disallowed words.
> - Reporting and blocking: any profile can be reported and blocked from its ··· menu (Report @username, Block @username). A received invitation and an opened share link each have a Report action.
> - Moderation: reports go to a moderation queue that we aim to review within 24 hours. We can remove profile text, revoke shared links, withdraw invitations and suspend accounts. A blocked person's share links stop opening for the person who blocked them, and a suspended account's links stop opening for everyone.
> - Contact: support@gainpeak.app.
>
> **Account deletion:** You → Settings → Delete account, confirmed with the account password. It deletes the account and all its data. It is also available from the age-check and "account isn't available" screens.
>
> **Permissions:**
> - Camera and microphone access is requested only when the user takes a photo or video for a progress card.
> - Choosing an existing photo uses the system photo picker, which needs no permission.
> - Saving a card to Photos asks for add-only access.
> - The app doesn't use location, the phone's contacts, Apple Health, tracking or push notifications. The friends list lives inside GainPeak and is declared in App Privacy.
>
> **Safety:** calls and suggested weights are estimates from the user's own log, not medical advice, and the app says so beside them. The Terms of Service (https://gainpeak.app/terms) and Privacy Policy (https://gainpeak.app/privacy) are linked in Settings and at sign-up.

**Version B** (only if the demo account ever has no history): the same text, with the first "What to try" bullet replaced by:

> - The demo account has a plan but no logged workouts yet. Calls, records and trends appear once a few workouts are logged; logging one workout shows the flow.

## 5. Rejection-risk audit (for the App Store release of build 1.1.0 (7))

**Confirmed gaps today. Each is fixed by the launch tickets before submission:**

| # | Guideline | Finding | Fix |
|---|---|---|---|
| C-1 | 1.2 User-Generated Content | No way to report offensive content or users, and no filter on profile text or shared names. Blocking exists but **share links ignore blocks and suspension** (`workout-share-access.ts` `readShareByCode`). | **Fixed on staging** (#556, #557): reports on web and iPhone, the admin queue, the filter, and share links that respect blocks and suspension |
| C-2 | 5.1.1 purpose strings, and Info.plist accuracy | An unused `NSFaceIDUsageDescription` with Expo's generic text will be in the production Info.plist | **Fixed for build 7** (#557) |
| C-3 | 2.1 App Completeness (reviewer can evaluate) | The demo account works (verified) but had no history, so the core value (calls, trends, records) couldn't be seen | **Done 2027-01-01:** synthetic history seeded and verified (§2.2) |
| C-4 | 5.1.1(i) Privacy Policy accuracy | Once age checks, acceptance records and reports ship, the published policy says "Sign-up doesn't ask for or check your age" and doesn't mention reports. ImprovMX isn't listed. | **Updated on staging** (#556). It is published with the same release. |
| C-5 | 2.3 Accurate metadata, and age rating | The App Store age rating was **9+**, but the Terms require 13+ and the app refuses under-13 sign-ups. | **Done by the owner 2026-12-31:** age rating 13+ |

**Checked and OK:**
- **5.1.1(v) Account deletion:** in the app, password-confirmed, and it really deletes.
- **4.8 Login services:** only GainPeak's own email/password sign-in, so Sign in with Apple is not required.
- **3.1.1 / 3.1.3 Payments:** the app sells nothing, shows the plan read-only, and has no purchase links.
- **5.1.2 Data use:** no tracking, no third-party analytics.
- **Privacy Policy URL:** reachable in the app and set in App Store Connect.
- **Demo account:** valid.

**Speculative. No action unless App Review raises them:**
- Web pages opened from the app (Privacy, Terms) use the marketing frame, whose header links to Pricing. Pricing shows the prices with "subscriptions are temporarily unavailable" and no checkout. This is low risk under 3.1.3 because nothing can be bought.
- The 9+ rating combined with friends and sharing: Apple may suggest a higher rating. C-5 covers it.
