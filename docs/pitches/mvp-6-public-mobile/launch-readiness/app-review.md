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

## 2. What the reviewer account still needs before submission

1. **Eligibility and acceptance (after GAIN-376 ships).** The account is "undetermined" like every existing account. **Recommended:** after the Production release, you sign in to it on the web and complete the flow (adult date of birth, accept Terms, acknowledge the Privacy Policy), so the reviewer lands straight in the app. The App Review notes explain the flow, and the reviewer can see it by creating their own account.
2. **Representative synthetic history.** R-7 approved it, on condition that the plan is reported before it runs. The tool is built and tested (`scripts/operator/reviewer-demo/`); the planned operation and its commands are in `runbook.md` §6. **It has not been run.** Today the reviewer would see a plan with no history, so calls, trends, records and goals are empty. What the tool does (the full plan is in `runbook.md` §6):
   - it acts on this one named account, matched by email and user id;
   - a dry run comes first, then one transaction, using the app's own write functions;
   - it creates every past scheduled Upper and Lower workout of the existing block, from its start to yesterday, as completed workouts with synthetic sets (reps and RIR). It adds one goal, and one gym only if the account has none. It adds no cardio;
   - every weight and rep is synthetic and never copied from another account;
   - it prints the counts of other accounts' training rows before and after.

   It would run **after** the Production release so it uses the final code paths.

## 3. Owner-controlled credential reset (only if ever needed)

1. In the Supabase dashboard for `gainpeak-prod`: Authentication → Users → find the reviewer email → **Reset password** (sends the recovery email to the `+apple-review` alias, which reaches your inbox), **or** "Update user" → set a new password you generate in your password manager.
2. Store the password only in your password manager and in `~/.overload-prod/apple-review.txt` (`EMAIL=` and `PASSWORD=` lines, `chmod 600`).
3. Paste it into App Store Connect → App Review Information → Sign-in required.
4. Never put it in Git, Linear, a chat or a log.

## 4. Draft App Review notes (paste into App Store Connect → App Review Information → Notes)

**Reconciled 2026-12-31** with the final staging implementation, the privacy audit (`app-privacy-answers.md`) and the screenshot package (GAIN-384):
- The Permissions line now says the app doesn't read the **phone's** contacts or Apple Health. The privacy label declares Contacts (the in-app friends list) and Fitness, and the old wording ("no … contacts, health data") would read as a contradiction.
- "The demo account has sample history" is true only after the reviewer-demo operation (§2.2) has run. If you submit before running it, delete that sentence. Otherwise the calls, trend and records shown in the screenshots won't be there for the reviewer.
- Everything else matches build 1.1.0 (7): the account check and acceptance flow, Report and Block, the safety line, in-app deletion, no purchases, and Pro included at no charge.

> GainPeak is a strength-training tracker. Lifters build their own training plan, log each workout set by set, and see a per-lift call (progress, hold, or deload) computed from their own logged sets and the rep range in their plan. It is not a coach and never generates programs.
>
> **Sign-in:** use the demo account provided. On first sign-in you may be asked to confirm your date of birth and accept the Terms of Service and Privacy Policy (GainPeak requires users to be 13 or older; users under 18 confirm a parent's or guardian's permission). The date of birth is used only for that check and is not stored. You can also create a new account from the sign-up screen.
>
> **What to try:** Today shows the planned workout. Start it, log a set (weight, reps, optional effort rating), and finish. Plan shows the block; History shows past workouts and each exercise's history, records and trend; Goals has the lifter's targets. The demo account has sample history.
>
> **Pro and billing:** Pro features are currently included for every account at no charge. The app contains no purchases, no subscription offers and no links to buy anything. Paid web subscriptions are not available yet.
>
> **User-generated content (Guideline 1.2):** users have a profile (username, optional display name and bio), can add friends, and can share workout templates or blocks with people they choose. There is no feed, chat or messaging. Profiles are private by default. Usernames, display names, bios and shared names are checked against a list of disallowed words. Any profile can be reported and blocked from the … menu on it (Report @username, Block @username). A received invitation and an opened share link each have a Report action. Reports go to a moderation queue we aim to review within 24 hours, and we can remove content and suspend accounts. Contact: support@gainpeak.app.
>
> **Account deletion:** You → Settings → Delete account, confirmed with the account password. It deletes the account and its data.
>
> **Permissions:** the camera, microphone (video recording) and photo-library add permissions are requested only when the user makes a progress card. The app doesn't use location, the phone's contacts, Apple Health, tracking or push notifications. The friends list lives inside GainPeak and is declared in App Privacy.
>
> **Safety:** calls and suggested weights are estimates from the user's own log, not medical advice. The Terms of Service (https://gainpeak.app/terms) and Privacy Policy (https://gainpeak.app/privacy) are linked in Settings and at sign-up.

## 5. Rejection-risk audit (for the App Store release of build 1.1.0 (7))

**Confirmed gaps today. Each is fixed by the launch tickets before submission:**

| # | Guideline | Finding | Fix |
|---|---|---|---|
| C-1 | 1.2 User-Generated Content | No way to report offensive content or users, and no filter on profile text or shared names. Blocking exists but **share links ignore blocks and suspension** (`workout-share-access.ts` `readShareByCode`). | **Fixed on staging** (#556, #557): reports on web and iPhone, the admin queue, the filter, and share links that respect blocks and suspension |
| C-2 | 5.1.1 purpose strings, and Info.plist accuracy | An unused `NSFaceIDUsageDescription` with Expo's generic text will be in the production Info.plist | **Fixed for build 7** (#557) |
| C-3 | 2.1 App Completeness (reviewer can evaluate) | The demo account works (verified) but has no history, so the core value (calls, trends, records) can't be seen | Synthetic history, §2.2 (needs approval) |
| C-4 | 5.1.1(i) Privacy Policy accuracy | Once age checks, acceptance records and reports ship, the published policy says "Sign-up doesn't ask for or check your age" and doesn't mention reports. ImprovMX isn't listed. | **Updated on staging** (#556). It is published with the same release. |
| C-5 | 2.3 Accurate metadata, and age rating | The App Store age rating is **9+**, but the Terms require 13+ and the app refuses under-13 sign-ups. That isn't a guideline violation (stricter is allowed), but it's inconsistent. | **Owner decision:** set the age rating to 13+ to match (recommended) |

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
