# App Store listing consistency for 1.1.0 (GAIN-384, GAIN-380)

> This is an owner guide, written 2026-12-31. Nothing has been entered in App Store Connect. The screenshots are described in `docs/marketing/appstore-screenshots.md`, and the files are in `~/Dev/gainpeak-appstore-assets/1.1.0/final/`.

## 1. Do the screenshots show what ships?

Every frame is a native capture of the staging release candidate (`0f4b8c40`). Each feature it shows is in Production today, or is in the 1.1.0 (7) release set.

| # | Frame | What it shows | In 1.1.0 (7)? | Access |
|---|---|---|---|---|
| 1 | Know what to lift today. | Today with Progress, Deload and Hold calls | Yes (Production since GainPeak 2.0, 2026-12-24) | **Pro**: `progression_insights` |
| 2 | Progress, hold or deload. | Exercise history: Next time with the reason, the safety line, records | Yes. **The safety line ships with the launch-readiness release** (GAIN-379, #556/#557), so 1.1.0 (7) must include those commits, as the runbook's release order already does | **Pro**: `progression_insights`, `exercise_history_intelligence` (rep records) |
| 3 | Make every set count. | The workout: the call, set 1 logged, set 2 pre-filled | Yes | Logging is **Free**; the call is **Pro** |
| 4 | Your training. Your plan. | Plan: the block, its week, the sessions | Yes | **Free** |
| 5 | See how far you've come. | Estimated 1RM trend | Yes | **Pro**: `e1rm_trends` |
| 6 | Reach your potential. | Goals with progress rings | Yes | **Free** |

**Pro shown as available is accurate today.** Production runs with `OVERLOAD_FREE_PRO_PERIOD=true` (per the release records, e.g. `docs/releases/2026-11-pitch-27-sharing-friends-plan-library-production.md`; the live value wasn't re-read), so every account resolves to Pro (`apps/web/src/lib/entitlements/resolve.ts`). The reviewer account's Pro comes from this period (`app-review.md` §1, verified 2026-12-25). In the app, Settings says: "Pro is currently included for everyone at no charge. Paid subscriptions are temporarily unavailable." (`packages/shared/src/billing/copy.ts`).

**If the period ever ends,** a Free account sees the quiet Pro note in place of frames 1, 2, 3 and 5's calls, records and trend. At that point the listing needs a line saying those features need Pro, and an in-app way to get Pro that follows App Store rules. Both are outside this release.

## 2. Recommended description wording

**Rules this wording follows:**
- It describes the access as current, without promising it lasts.
- It names no price, subscription or web checkout. Guideline 3.1.1 bars metadata that points to a purchase outside in-app purchase, and there is nothing to buy in the app.
- It makes no AI, coaching or program-generation claim (product boundaries).

**The access sentence (the part you asked for):**

> All of GainPeak's features, including progression recommendations, are currently included with every account at no charge. There are no in-app purchases.

**A full description built around it** (about 1,000 characters; Apple allows 4,000):

> GainPeak is a strength training tracker for lifters who write their own plan. Log every set, and GainPeak shows you, lift by lift, whether to progress, hold or deload next time, with the reason. It works this out from your own logged sets and the rep range in your plan.
>
> • Today: your planned workout, with a recommendation for each lift.
> • Log weight, reps and effort (reps in reserve), pre-filled from your last session.
> • Build your own blocks and sessions, with scheduled deload weeks.
> • An estimated 1RM trend, records and the full history of every lift.
> • Goals: set a target weight and reps and see how close you are.
> • Friends, if you want them: share a workout or a block with people you choose. Profiles are private by default.
>
> GainPeak doesn't write programs for you and isn't a coach. Recommendations and suggested weights are estimates from your own log, not medical advice.
>
> All of GainPeak's features, including progression recommendations, are currently included with every account at no charge. There are no in-app purchases.

**Optional extras, if you want them:**
- **Subtitle** (30 characters at most): "Know when to add weight" (23).
- **Promotional text** (170 at most; it can change without a new version): "Train on your plan. GainPeak shows you when to progress, hold or deload each lift, from your own logged sets."

Leave out: "free forever", "AI", "coach", "best", "#1", any mention of Pro pricing or web subscriptions, and "Apple Health" (the app has no HealthKit).

## 3. App Review notes

`app-review.md` §4 was reconciled on 2026-12-31 with:
- the privacy audit: the phone's contacts and Apple Health versus the declared Contacts (friends list) and Fitness;
- the reviewer-demo dependency: "The demo account has sample history" holds only after §2.2 has run.

The Pro and billing paragraph already matches the access sentence above.
