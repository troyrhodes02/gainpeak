# Overload 2.0 · D — Landing & Integration (design)

**Version:** 0.2 (draft, 2026-12-15; review fixes of #525, spec RD-D-49 to RD-D-72)
**Pitch source:** [pitch.md](pitch.md) (the owner's brief §10, §11 Phase D and §13).
**Focus:**

- the public landing page (`/`, served by `/welcome` for a signed-out visitor) in the Layered language, at 390, 768, 1024 and 1440 px, light and dark;
- its words: what each section claims, the iPhone beta wording, the privacy promise, the Help links, the Free and Pro lists;
- the public header and footer, the pricing page's lists, and the changelog's empty state;
- the screenshots and the social (Open Graph) image, and how they are made;
- the two admin labels the BLIZZY clean-up neutralizes.

**Inputs:**

- the program contract [../o2-00-design-governance/design.md](../o2-00-design-governance/design.md): §2 color tokens (`canvas`, `canvasWash`, `surface`, `surfaceRaised`, `edge`, `accent`, `accentText`, `accentSoft`, `textSecondary`), §3 type roles, §4 space and radii, §5.1 Card, Button, SectionLabel, Chip, Note, §6 icons, §8 motion (Reduce Motion), §9 accessibility, §11 visual regression, §13 voice;
- the README decisions OD-1, OD-11, OD-12, OD-14, OD-15, OD-16 and RD-8;
- [../phase-3-architecture.md](../phase-3-architecture.md) §9 (Free and Pro), §11 (landing brief, revised structure, screenshots needed, responsive rules, BLIZZY leftovers), §12 questions 11 and 12;
- the boards. **No approved board draws the landing page.** The boards bind what the screenshots show (they are captures of shipped 2.0 screens that already passed their own visual reviews): `p3w-dToday-*`, `r3c-today-*`, `p3t-today-*`, `r3c-workout-*`, `p3x-spotlight-*`, `p3p-historyEx-*`, `p3w-dHistory-*`, `p3s-me-*`, `p3h-help-*`. `p3e-dBilling-*` binds the Free and Pro list words. The preview ([preview.tsx](preview.tsx)) is this page's visual contract (spec RD-D-6);
- the shipped code: `apps/web/src/app/(marketing)/welcome/page.tsx`, `pricing/page.tsx`, `changelog/page.tsx`, `layout.tsx`; `components/marketing/*`, `components/landing/*`; `lib/marketing/{copy,cta,context,screenshots,site}.ts`; `lib/landing/*`; `app/opengraph-image.png`, `app/layout.tsx` metadata; `components/admin/overview.tsx`; `app/admin/billing/page.tsx`; `packages/shared/src/billing/features.ts`; `packages/shared/src/help/articles/*`.

## 1. Vision

A lifter who hears about Overload opens the site on their phone between sets. In one scroll they see the real app (their block, the week, today's workout, one lift worth a look), read in plain words what it does and what it will never do, and know where it runs: any browser, and a private iPhone beta. Every line is something they can check in the app the minute they sign up. Nothing is exaggerated, nothing counts down, and no stranger's training is in a picture.

## 2. Design principles

1. **The product is the proof.** Real captures of a demo account, not drawn mock-ups or stock photography.
2. **One claim per section, and it is true.** Each sentence maps to a shipped feature in the claim ledger (spec §7). A claim that only becomes true with the 2.0 release is marked so.
3. **Say where it runs, exactly.** Web today; iPhone in a private TestFlight beta; nothing about the App Store or Android.
4. **Quiet commerce.** Free first. Pro is named by what it does. Availability comes from the server; no countdown, banner, scarcity or social proof.
5. **Layered, restrained.** Layered cards on the canvas, solid blue actions with no glow (OD-15), one accent per view.
6. **Help is a link away.** Each feature section ends with the Help article that explains it.

## 3. What ships today, and what D changes

| Surface | Today (staging) | After D |
|---|---|---|
| Landing hero | Stock photo, drawn call card, grid backdrop, radial wash | Words left, a real desktop + phone Today capture pair right; `canvasWash` only |
| Landing body | The day (drawn Today panel), two photo bands, the call, the log, the trend (invented chart), per gym (photo + invented weights), won't-do band, plans, CTA | The eleven sections of architecture §11 (§5 below), each with a real capture or none |
| Free list | 8 lines, missing shipped Free features | 10 lines covering what Free really includes (§5.9) |
| Pro list | The shared capability lines (A6) | Unchanged source; shown on the landing too |
| iPhone | Not mentioned | "On the web, and in a private iPhone beta" (§5.10) |
| Privacy line | "won't … show your training to anyone" | "Your training stays private. You choose what friends see." |
| Help | Footer link only | A Help link per feature section, a Help section, the footer link |
| Header on phones | Lockup and a menu button with a sheet | Lockup, Sign in and the primary action; no menu button (§6.1) |
| Changelog, empty | "Overload is almost here … public launch" | "No public release notes yet." (§6.3) |
| OG image | 1536 × 1024 glowing wordmark | 1200 × 630 Layered card: the shipped lockup (mark and word) and a real dark Today capture, no glow (§8) |
| Admin overview tile | "Signed up via /blizzy" | "Creator campaign signups" (§9) |
| Admin billing card | "Promotions" | "Promotion code", with a historical note (§9) |

## 4. Visual language

- **Canvas:** `canvas`, with the shipped `canvasWash` behind the hero only. No grid pattern, no radial blue wash, no photography.
- **Sections:** a section is a block on the canvas, separated by 96 px (desktop) or 64 px (phone) of space and a top `edge` hairline. No alternating tinted bands.
- **Cards:** the Layered `Card` (`surface`, radius 20, `cardRing`, the dark top gradient from `surfaceTop`). Plan cards and the closing call to action are cards. Section text sits on the canvas, not in a card.
- **Screenshot frames:** a capture sits in a frame card: radius 20 for desktop captures, radius 36 with an 8 px `surfaceRaised` rim for phone captures (a token frame, not a drawn device). `elevation.card` only. No tilt, no perspective, no glare.
- **Type:**
  - hero title 48/56 (`display` size, weight 600, −0.03em) at 1024+, 36/42 at 390–767; the second clause in `textSecondary`, as the Today greeting does;
  - section titles `title1` (28/34); section labels `label` (12/16 uppercase, +0.06em) in `textSecondary`;
  - body `body` at 17/26 on the landing for reading comfort (a public-page size within the `body` role's family; spec RD-D-7), `callout` for captions.
- **Color:** blue (`accent`) for actions and links (`accentText`) only. The Pro chip is `accentSoft` with `accentText`. No status colors on the landing except inside captures.
- **Icons (map only):** `check` (list rows), `circle-question-mark` (Help links), `lock` (privacy line), `map-pin` (per-gym), `sparkles` (Pro chip), `chevron-right` (link rows and "See pricing"). Lucide, 1.75 stroke at 20 px, 2 at 16 px.
- **No glow** anywhere (OD-15): buttons are solid fills; images have neutral elevation.

## 5. The landing, section by section

Words are final drafts for the owner (spec RD-D-11). Each section's claim and its ledger entry are in spec §7.

### 5.1 Hero

- Label: **PROGRESS · HOLD · DELOAD**
- Title: **You logged the reps.** *Know what to do next.* (second clause `textSecondary`)
- Body: "Overload reads each set you log against the plan you wrote, then makes the call for every lift: go up, hold, or back off."
- Actions: the server-resolved call to action (`ModeCta`, unchanged rules): public mode "Create an account" (primary) and "Sign in" (secondary), with the trial note under them; closed mode "Sign in" and "Overload isn't taking new accounts right now."; signed in "Open Overload".
- Media: the **Today pair**: desktop Today (`today`, desktop) with the phone Today (`today`, phone) overlapping its lower right corner. Caption under the pair: "Example data from a demo account."
- At 390 px only the phone capture shows, centered, under the actions.

### 5.2 Today in one look

- Label: **TODAY**
- Title: "Your block, your week and today's workout, in one look."
- Body: "Today shows which week of your block you're in, when the deload week comes, and the workout that's up. Under it, the Progress Spotlight features one lift: its best set on Free, plus its trend and call with Pro."
- Media: `spotlight` (phone): Today scrolled so the workout card and the Progress Spotlight are in view.
- Help link: "The Progress Spotlight" → `/help/progress-spotlight`.

### 5.3 The call (Pro)

- Label: **THE CALL** with the Pro chip.
- Title: "The call, and the reason."
- Body: "“Ready to go up” comes with the weight to try and the sets that earned it. A hold says what's left to earn. A deload says where the sets fell short." / "Overload never changes your plan or your weights for you."
- Media: `exercise` (desktop at 1024+, phone below): History → Exercises → Barbell Bench Press: Next time, the record tiles and the e1RM trend.
- Help link: "How calls work" → `/help/how-calls-work`.

### 5.4 The log

- Label: **THE LOG**
- Title: "Every set, kept as you logged it."
- Body: "Enter the weight and reps right in the exercise card, with last time's sets beside them. Add an exercise to today's workout without changing your plan. Fix a finished workout later from History: nothing changes until you save, and nothing is deleted." (spec RD-D-49)
- Media: `workout` (phone): the exercise card with the inline set editor open on set 2. At 1024+ `history` (desktop) sits behind it, as in the hero pair.
- Help link: "Fix a finished workout" → `/help/edit-a-finished-workout`.

### 5.5 Per gym

- Label: **PER GYM**
- Title: "Machines aren't universal."
- Body: "The same machine takes a different load from one place to the next, so machine and cable weights are tracked per gym. Barbells and dumbbells stay the same everywhere."
- Media: none. A single `map-pin` row beside the text reads "Machine weight is kept per gym", the exact line the workout card shows (spec RD-D-16).
- Help link: "Gym-specific weights" → `/help/gym-specific-weights`.

### 5.6 Training with friends

- Label: **FRIENDS**
- Title: "Train with friends, privately."
- Body: "Send a friend a workout or a whole block. They get their own copy to train from, never your weights, reps or history. Turn a reached goal or a new best set into a progress card and share it where you like."
- Privacy line (a `Note` with `lock`): **"Your training stays private. You choose what friends see."** Under it, `callout`: "Friends see your username, display name and bio, and only what you turn on: the names of lifts with a new best set, your workout count, or your block's week. Each starts at Only me."
- Media: `profile` (phone): You, the profile header, counts and the What friends see card.
- Help link: "What friends can see" → `/help/what-friends-can-see`.

### 5.7 Help built in

- Label: **HELP**
- Title: "Answers inside the app."
- Body: "Search Help & guides in your own words, follow a short how-to that links straight to the screen, or replay a short tour. In a workout, the ? beside a call explains it without leaving your set."
- Action: a secondary button "Browse Help & guides" → `/help`.
- Media: `help` (phone): Help & guides with search and topics.

### 5.8 The boundary

- Label: **THE BOUNDARY**
- Title: "What Overload won't do."
- Body: "It won't write your program, coach you, or run ads. You build the plan; Overload keeps the record and makes the load call inside it." / "Private by default: nothing you log is shown to anyone unless you choose to."
- A card on the canvas (not a photo band), the same in both themes' token values.

### 5.9 Plans

- Label: **PLANS**
- Title: "Logging is free. The call is Pro."
- Intro: "Everything you enter stays yours on either plan."
- **Free card:** "Free", "Free forever.", then the shared Free list (spec §8.2):
  1. Plans, blocks and sessions, with a plan library
  2. Guided logging, with RIR and bodyweight sets
  3. Wing-It workouts and this week's schedule changes
  4. Full history with a calendar, and fixes to finished workouts
  5. Goals and their progress
  6. Gyms, with machine weights per gym
  7. Cardio log
  8. Friends, shared workouts and blocks, and progress cards
  9. Export and account deletion
  10. No ads, ever
- **Pro card:** "Pro" with the Pro chip, then the server-resolved availability line (`ProAvailability`, unchanged): during the free-Pro period the badge "Included for everyone right now" and its note; while billing is off "Not on sale yet" and the landing-only line "Pro subscriptions aren't on sale yet." (the pricing page's "These are the prices when they are." would point at prices the landing does not show; spec RD-D-51); when on sale, nothing. Then the list: "Everything in Free" and the capability lines (`proFeatures({ client: "web", planImport: false })`):
  - Progress, hold, and deload calls, with the weight to try and the reason (`progression_insights`)
  - e1RM trend and stall detection (`e1rm_trends`)
  - Rep records and the call each past session led to (`exercise_history_intelligence`)
- No price on the landing; prices live on `/pricing` (spec RD-D-15). A quiet "See pricing" text button with `chevron-right` → `/pricing`.

### 5.10 Where it runs

- Label: **WHERE IT RUNS**
- Title: "On the web, and in a private iPhone beta."
- Body: "Overload works in any modern browser, on your phone or at your desk. An iPhone app is in a private beta for invited testers through Apple's TestFlight. It isn't on the App Store." / "One account works in both, and everything you log shows up on each. Your Free or Pro plan and billing are managed on the website." ("Plans" alone could mean training plans, which the iPhone builds; spec RD-D-50)
- No button, no store badge, no QR code, no Android line.
- Help link: "Use Overload on iPhone and the web" → `/help/iphone-and-web`.

### 5.11 Closing call to action

- A card, centered text.
- Label: **GET STARTED**
- Title: "Log the work. Get the call."
- Body: "Overload keeps every set you log and, on Pro, tells you whether to progress, hold, or deload, on the plan you wrote, at the gym you're in."
- Actions: `ModeCta` (hero placement).

### 5.12 Section order and anchors

hero · `today` · `call` · `log` · `gyms` · `friends` · `help` · `boundary` · `plans` · `platforms` · `get-started`. Each section is a `<section aria-labelledby>` with its title as `h2` (the hero title is the only `h1`).

## 6. Other public surfaces

### 6.1 Header (all public pages)

- **1024+:** the shipped lockup (`OverloadLockup`, never redrawn), then Pricing · Help · Changelog text links, then on the right "Sign in" (quiet) and the primary action from `ModeCta`.
- **768–1023:** the same, links condensed to Pricing · Help.
- **Under 768:** the lockup, then "Sign in" (text button, 44 px target) and the primary action (small primary button) with a short label so both fit at 390 px: "Create account" (public), "Join" (legacy invite), "Open Overload" (signed in, no Sign in); closed mode shows "Sign in" alone as the primary (spec §8.5, RD-D-67). **No menu button** (spec RD-D-9); Pricing, Changelog and Help are in the footer and in the page.
- Glass header on scroll (`glass`, with `glassSolid` under Reduce Transparency), `edge` bottom hairline.

### 6.2 Footer

Unchanged links (Pricing, Changelog, Help, Privacy Policy) and "© Overload", restyled to tokens.

### 6.3 Changelog empty state

A card: **"No public release notes yet."** / "Signed in, you'll find every update to Overload in the app under What's New." The list rendering for public entries is unchanged. Publishing a first public entry is an owner decision (spec OQ-D-2).

### 6.4 Pricing

Layout unchanged (A6). The Free list becomes the ten lines in §5.9, because `/pricing` reads the same shared list. The meta description drops nothing.

## 7. Screenshots

Every image is a real capture of the demo account (spec §9), in light and dark, at the sizes in spec §9.3.

| Shot | Client | Screen and state | Reference it must look like | Used in |
|---|---|---|---|---|
| `today` desktop | Web 1440 × 900 | Today, signed in as the demo, before the workout: brand row, greeting, block card, workout card, Spotlight and Goals in the right column | `p3w-dToday-*` | Hero |
| `today` phone | Web 390 × 844 (an owner iPhone capture may replace it) | Today, top of the screen | `r3c-today-*`, `p3t-today-*` | Hero |
| `spotlight` phone | Same rule | Today scrolled to the workout card and Progress Spotlight | `p3x-spotlight-*`, `p3t-todayScroll-*` | Today in one look |
| `exercise` desktop and phone | Web 1440, web 390 | History → Exercises → Barbell Bench Press | `p3p-historyEx-*` | The call |
| `workout` phone | Same rule as `today` phone | The workout, Barbell Bench Press, set 2 open in the inline editor | `r3c-workout-*` | The log |
| `history` desktop | Web 1440 | History → Workouts, list and detail | `p3w-dHistory-*` | The log |
| `profile` phone | Same rule | You: header, counts, What friends see | `p3s-me-*` | Friends |
| `help` phone | Same rule | Help & guides inside the app (`/you/help`, signed in): search, suggested questions, topics | `p3h-help-*` | Help |

- **Phone frames** are web phone captures by default; the web phone layout is the same Layered screens and five tabs as the app. A real iPhone capture replaces one only if the owner supplies it (spec RD-D-59).
- **Alt text** describes what the screen shows for the demo account ("Overload's Today screen for a demo account: Strength Block 2, week 4 of 6, and Upper A ready to start."). No captions claim a capture is the iPhone app unless it is one (spec RD-D-24). No alt text or caption names a username, an email, "Staging" or "Tester".
- **No metadata:** every image is written without EXIF, XMP, text or C2PA chunks (spec §9.7).
- **Theme:** the page shows the capture matching the visitor's appearance.

## 8. The social image

- 1200 × 630, dark only (social cards don't follow the viewer's theme).
- Left: the shipped lockup, composed as `OverloadLockup` is: the mark (`overload-mark.png`) 56 px tall and the word "Overload" in Geist semibold, tight tracking, in the `text` token, on the dark `canvas`. It is captured from the shipped component, never retyped, and never the black `overload-logo.png` or the glow icon (spec RD-D-58). No glow, no tagline.
- Right: the dark desktop Today capture, cropped to the greeting, block card and workout card, in a radius-20 frame card that bleeds off the right and bottom edges.
- `canvasWash` behind; nothing else. No claim text in the image (§11 "no text in images"; the brand name is the logo).
- Alt: "Overload's Today screen from a demo account, beside the Overload logo."

## 9. Admin labels (web-only, owner-only)

- **Overview → metrics:** the tile "Signed up via /blizzy" becomes **"Creator campaign signups"**, caption **"Historical: recorded until the campaign page closed"**. The number is unchanged (accounts with `signup_campaign = blizzy`).
- **Billing → card:** the heading "Promotions" becomes **"Promotion code"**. The code, its terms ("BLIZZY — 25% off Pro for 3 months") and "Redemptions n / 200" stay, because they are a valid discount's live facts. A `caption` line is added: "From the creator campaign. Its page closed (OVE-118); Stripe Checkout still accepts the code while it is active in Stripe."
- Nothing else on either page changes.

## 10. Responsive behaviour

| Width | Behaviour |
|---|---|
| 390 | One column, 16 px page padding. Hero: text, actions, then the phone capture (max 300 px wide). Feature sections: label, title, body, Help link, then the capture. Plan cards stack (Free first). Header: lockup, Sign in, primary action. |
| 768 | One column, 24 px padding. Hero: text, then the Today pair (desktop capture full width, phone capture overlapping its lower right at 36%). Feature sections stack as at 390 with wider captures. Plan cards side by side. |
| 1024 | Two columns inside a 1200 px max container, 32 px padding. Hero: text in 5/12, pair in 7/12. Feature sections alternate text and media sides. |
| 1440 | As 1024, centered at 1200 px. |

- No horizontal overflow at any width; captures scale with `max-width: 100%`.
- Buttons are at least 44 px tall (primary 52 on phones, 48 on desktop).

## 11. Motion

- Sections and captures fade and rise 8 px on first view with the `standard` preset, once. Under Reduce Motion they are simply present (no transform, no fade).
- No hover lift on cards. Links underline on hover; buttons follow the shipped pressed state.
- No autoplay, no carousel, no parallax.

## 12. Accessibility

- One `h1`; every section labelled by its `h2`; the skip link stays.
- Captures have descriptive alt text; the pair's second image is described separately.
- Help links say what they open ("How calls work"), never "Learn more".
- Contrast: every text pair is a token pair already at AA (design.md §2.4). Captions over the canvas use `textSecondary`.
- Focus rings are the shipped Layered ring.
- At 200% zoom the page reflows to the one-column layout with no lost content.

## 13. Privacy and data sensitivity

- Only the dedicated demo account appears in images: fictional name "Sam Rivera", username `overload_demo_sam`, a fictional friend "Jordan Lee" (`overload_demo_jordan`). The `overload` prefix is reserved, so no real account can hold either handle (spec RD-D-52). No email, no Settings screen. Phone frames are web captures with no device status bar; an owner-supplied iPhone capture has its status bar set to 9:41, full battery, no carrier.
- The page reads no account data. The CTA reads only whether an auth session exists, the signup mode and the billing state (shipped `getMarketingContext`).
- No analytics, no third-party scripts, no tracking added.

## 14. Both themes

Every section is drawn in light and dark from tokens. Captures come in light and dark pairs. The boundary card and the closing call to action use `surface`, not a forced dark band (the old page forced dark photography in both themes).

## 15. Component inventory

All existing Layered components; nothing new enters the inventory:

- `Card`, `Button` (primary, secondary, quiet, text), `SectionLabel`, `Chip` (Pro), `Note` (privacy line), `Row` (Help link rows).
- `ScreenshotFrame` (marketing-only, restyled to the frame rules in §4; it already exists and stays a marketing component, not an inventory component).
- `ModeCta`, `ProAvailability`, `WhenBilling` (unchanged behaviour, restyled).

## 16. Visual acceptance and deviations from the boards

- There is no landing board, so nothing on the landing can deviate from an approved board. The preview is the contract; the owner reviews it with this PR.
- The captures must match their boards in §7 because they are the shipped screens; a capture that does not (for example, a stale staging deploy) is retaken, never edited.
- Deviation from architecture §11: the hero button "Get the iPhone beta" is not drawn (spec RD-D-12). Architecture §11 itself made it conditional on an owner decision on public TestFlight wording.

## 17. Out of scope

Terms of service; a public 2.0 release note (owner decision, OQ-D-2); Android; video; a waitlist or email capture; translations; any in-app screen.

## 18. Plan placement and client scope

| Surface | Shared logic | API | Web UI | Mobile UI | Reason |
|---|---|---|---|---|---|
| Landing, pricing, changelog | `billing/features.ts` Free list (words only) | none | yes | none | Public pages are web-only |
| Admin labels | none | none | yes | none | The admin area is web-only |
| Screenshots | none | none | captures of web (every phone frame by default) | optional owner captures of the staging dev build, no code change | The app is photographed, not changed |
| `iphone-and-web` Help sentence | `help/articles/getting-started.ts` | none | yes | yes, by staging OTA | One shared catalogue |

Capability: none. Public pages are open to everyone; nothing here is gated. The Free and Pro lists describe the shipped capabilities; enforcement is unchanged on the server.

## 19. User guidance

- **Tour:** no step changes. D changes no in-app screen a lifter uses.
- **What's New:** no entry. The landing is outside the app; the admin labels are the owner's.
- **Help:** one sentence changes in `iphone-and-web` ("Your Free or Pro plan and billing are managed on the Overload website.", spec §8.8). The landing links to six shipped articles and the Help home, all in the web catalogue (`articlesFor("web")`; `how-calls-work` is audience "pro", which is informational only, since Help is never gated); a typed id union and a test pin them (spec §11).

## 20. Mobile design

Not applicable: D changes no iPhone screen. The one shared Help sentence (§19) reaches the staging app by a staging OTA, with no layout change. Phone images are web captures unless the owner supplies iPhone ones (spec §9.4).
