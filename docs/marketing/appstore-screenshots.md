# App Store screenshots: GainPeak 1.1.0 (iPhone)

**Ticket:** GAIN-384 (related to GAIN-382, the launch runbook).
**Status:** captured and composed on **2026-12-31**, waiting for the owner's visual approval. Nothing has been uploaded to App Store Connect.

These frames are **genuine native captures** of the iPhone app, taken in the iOS simulator. Each one sits under a headline. The app's interface is never drawn, edited or retouched, and no recommendation, value or state was added after capture. The only processing is a uniform scale-down inside a thin device edge, and a flatten to opaque RGB.

## Where they came from

| | |
| --- | --- |
| Build | A **Release** simulator build of the development app (`app.overloadtraining.dev`, scheme `overload-dev`) from staging `0f4b8c40`, the latest staging release candidate. Its bundle is embedded, so there is no dev launcher and no dev-menu overlay. It talks to the **staging** API, which runs on the `gainpeak-dev` Supabase project. **Never Production.** |
| Simulator | iPhone 18 Pro, iOS 27.2. The simulator's own screenshot is exactly 1206 × 2622. The status bar is overridden to 9:41, Wi-Fi and a full battery. |
| Account | A dedicated `gainpeak-dev` screenshot account made with `npm run dev:test-account -- --profile standard` (comp Pro). Username `gainpeak_demo_ios`, email `appstore-shots-1231@example.com`. The `gainpeak` prefix is refused by signup, so no real person can hold it. The name **Sam Rivera**, the display name, the bio, the time zone (Europe/London, so Today greets "Good morning") and three goals were entered through the app's and the website's own screens, never through SQL. The account is not a real person's, not the owner's, and not the Production reviewer account. |
| Data | The tool's seeded history: 32 workouts and 264 sets at two gyms (Northside Strength, Riverside Fitness), Strength Block 2 in week 4 of 6 with a deload every 6th week. The engine check passed: Bench Progress ("Try 185 lb today (+5 lb)"), Military Press Deload, Incline Dumbbell Press Hold. The workout frame logged set 1 as 185 × 8 at 2 RIR. It was first logged as 185 × 13 because the rep taps overshot, then corrected in the app with **Edit set**. Set 2 was entered but not logged. |

## The sequence (upload order)

| # | File | Appearance | Headline | Subline | Screen |
| --- | --- | --- | --- | --- | --- |
| 1 | `01-today.png` | light | Know what to lift today. | Training recommendations based on your own logged sets. | Today: Upper A with its Progress, Deload and Hold calls |
| 2 | `02-call.png` | dark | Progress, hold or deload. | A recommendation for each lift, with the reason why. | Bench exercise history: Next time expanded ("8 reps on every set, 2 sessions running"), the safety line and the records |
| 3 | `03-workout.png` | light | Make every set count. | Log weight, reps and effort with less typing. | The workout: the call, set 1 logged, set 2 open in the editor |
| 4 | `04-plan.png` | dark | Your training. Your plan. | Build your own blocks, sessions and deload weeks. | Plan: Strength Block 2, week 4 of 6, and this week's sessions |
| 5 | `05-trend.png` | light | See how far you've come. | An estimated 1RM trend for every lift you log. | Bench exercise history: the e1RM trend and its sessions |
| 6 | `06-goals.png` | dark | Reach your potential. | Target a weight and reps. See how close you are. | Goals: three lift targets with their progress |

**Why this order.** The first three frames carry the differentiator, which is the per-lift call made from the lifter's own logged sets. Frame 1 shows the calls in today's plan, frame 2 the reason behind a call, and frame 3 where the call meets the set being logged. Frames 4 to 6 cover the lifter's own plan, the trend and goals. The headlines describe what each screen shows. They never imply that the app writes a program or acts as a coach, and `shots.ts` refuses that wording, along with claims such as "best", "#1", "free" or medical words.

**Marketing words and app words.** The owner approved "recommendation" and "effort" for the sublines (2026-12-31). The app itself still says "call" and "RIR"; the listing copy does not change the app's terms.

**Typography.** The subline is Geist 46 px with balanced wrapping, set to an 800 px measure so every subline sits on two lines and the gap above the phone is the same in all six frames.

**Pro results.** Frames 1 to 3 show progression calls, which are a Pro capability. The screenshot account has comp Pro access; a new account gets the 14-day Pro trial, and a Free account sees the quiet Pro note in their place. The suggested listing wording is in `docs/pitches/mvp-6-public-mobile/launch-readiness/app-store-listing.md`.

## Files

Every file is kept **outside the repository**:

```text
/Users/williamtroyrhodes/Dev/gainpeak-appstore-assets/1.1.0/
├── raw/          today.png call.png workout.png plan.png trend.png goals.png   (1206 × 2622 simulator captures)
├── final/        01-today.png … 06-goals.png                                  (1206 × 2622, opaque RGB: upload these)
│                 contact-sheet.png                                            (the six frames in order, for review only)
└── alternates/   records.png today-scroll.png squat-trend.png                 (unused captures, kept for swaps)
```

## How to redo it

Only these are in the repository: `apps/web/scripts/appstore-shots/` (`shots.ts` holds the sequence and copy, `capture.ts` and `compose.ts`) and `apps/web/tests/unit/appstore-shots.test.ts`.

1. **Account.** Make a fresh account with `npm run dev:test-account -- --profile standard --username gainpeak_demo_ios --access pro …` (dry run first, then `--confirm-ref vdxrmfadikwzodjljbdi --execute`). Set the name, the time zone and the goals through the app's or the website's own screens. Choose the time zone so the account's local time gives the greeting you want.
2. **Build.** From `apps/mobile`, build the development app for the simulator in Release:
   ```sh
   xcodebuild -workspace ios/OverloadDev.xcworkspace -scheme OverloadDev \
     -configuration Release -sdk iphonesimulator -destination "id=<udid>" build
   ```
   Then run `xcrun simctl install <udid> <DerivedData>/…/Release-iphonesimulator/OverloadDev.app` and sign in as the screenshot account.
3. **Capture.** From `apps/web`, run `npx tsx scripts/appstore-shots/capture.ts --raw <outside-repo>/raw`. It checks the simulator model and the installed app, refuses a folder inside the repository, sets the status bar, then for each shot sets the appearance and opens the deep link. You do the shot's one manual step (shown on screen) and press Enter, and it saves the screenshot and checks its size. Use `--shot <id>` to redo a single frame. The workout shot always runs last, because it starts a workout and so changes Today.
4. **Compose.** Run `npx tsx scripts/appstore-shots/compose.ts --raw <…>/raw --out <…>/final`. It writes the six frames and the contact sheet. Look at every frame before uploading.
5. **Copy changes** go in `shots.ts` only. `npm test -- tests/unit/appstore-shots.test.ts` checks the count, the order, the lengths and the forbidden wording.

The manual taps were done with AXe (`brew install cameroncooke/axe/axe`), a command-line driver for the simulator, installed on this Mac only. It is a convenience, not a dependency of the repository; tapping by hand in Simulator works the same.

## Device sizes and App Store Connect

- **iPhone only.** `apps/mobile/app.config.ts` sets `supportsTablet: false` and portrait orientation, and there is no Watch app. So no iPad or Watch screenshots are needed.
- **One size, and it is the required one.** Every frame is 1206 × 2622. Apple's [screenshot specifications](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications) (read 2026-12-31) say: "To submit your app, you must provide screenshots for the following required display sizes: iPhone: At least one screenshot for iPhone with Dynamic Island (medium display)." That category lists 1179 × 2556 and 1206 × 2622 (portrait) for iPhone 18 Pro, 17 Pro, 17, 16 Pro, 16, 15 Pro, 15 and 14 Pro. No other iPhone size is required. Every other iPhone category is optional and falls back to scaled screenshots from a neighbouring category. The page also says: "Images can't include alpha channels or transparencies"; the frames are opaque RGB.
- **Optional, not made:** a Dynamic Island (large display) set (1320 × 2868 on iPhone 18 Pro Max). It is not required. To make one, change `OUTPUT` and `CAPTURE_DEVICE` in `shots.ts`, capture on the iPhone 18 Pro Max simulator (installed here) and re-run compose; the layout scales from `OUTPUT`.
- **Later:** the same page says iPhone Duo screenshots (1398 × 2034 outer, 2007 × 2853 inner) will be required "Starting in April 2027 … for any app using the iOS 27.1 SDK or later". They do not apply to a submission made before then.
- **Not included, by decision:** app preview videos, header assets and custom search result assets (owner brief, 2026-12-31).
