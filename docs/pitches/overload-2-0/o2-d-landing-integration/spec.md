# Overload 2.0 · D — Landing & Integration (spec)

**Version:** 0.1 (draft, 2026-12-15)
**Status:** Docs only (this PR). Implementation is four PRs into `staging` (§15). Production promotion is part of Overload 2.0 and needs separate owner approval.
**Linear:** milestone "Overload 2.0 — D Landing & Integration" (id `32e35df8-2205-4bb1-b3de-d899b20c44a3`) in project Overload V1. The workspace is at its free-plan issue limit, so no issue exists; the milestone description tracks progress and commits cite "(O2-D)".
**Pitch:** [pitch.md](pitch.md). **Design:** [design.md](design.md). **UI preview:** [preview.tsx](preview.tsx) (the landing's visual contract; read it before any UI work). **Runbook:** [runbook.md](runbook.md).
**Program:**

- [../README.md](../README.md) (OD-1, OD-11, OD-12, OD-14, OD-15, OD-16; RD-1 to RD-10; the status table);
- [../program-brief.md](../program-brief.md) §10, §11 Phase D, §12, §13;
- [../phase-3-architecture.md](../phase-3-architecture.md) §9, §11 (landing brief and CODE BLIZZY leftovers), §12 questions 11 and 12, §13 coordinated release;
- the shipped specs it builds on: Pitch 20 Public Landing Page & Changelog (claim ledger, `resolveCta`, the screenshot manifest, the demo seed), OVE-112 and OVE-118 (BLIZZY placement and the retired `/blizzy` page), OVE-266 (the free-Pro period), Overload 2.0 A5 (the help catalogue, public `/help`), A6 (the shared Free and Pro lists, `proFeatures`), C (the privacy wording, runbook §3 to §5).

**Client scope:** web (public pages and the admin area). iPhone: no code change, no OTA; the staging development build is photographed.
**Capability:** none. Public pages are open to everyone and nothing is gated; enforcement is unchanged.
**Migration:** none. **Production:** not authorized. **Billing:** no change (OD-11).

## 1. Summary

D finishes Overload 2.0 on staging. It redesigns the public landing page in the Layered language with words that are true, removes the last legacy campaign wording from what anyone but the owner can see, replaces the screenshots and the social image with reproducible captures of a seeded demo account, and prepares the acceptance pack: one regression pass across A1 to C on both clients, the owner's device-only list, the final report the brief asks for (§13), and the coordinated Production release written down as gated owner steps.

The core abstraction is the **claim ledger** (§7): every public sentence lives in `lib/marketing/copy.ts`, and each one maps to the feature that makes it true, its Production status today, and the **release dependency**: the 2.0 slice (and migration) that must ship in the same Production release for the sentence to stay true. Tests read the copy module and the rendered pages, so a claim cannot drift without a test or a ledger change.

"Working" means: the landing at 390, 768, 1024 and 1440 px in light and dark matches the preview and its baselines; no public surface names BLIZZY while the enum, data and discount are untouched; every image comes from the demo account through a committed script; and `acceptance.md` and the runbook let the owner run the whole release without guessing.

## 2. Problem

- The site cannot yet show what Overload 2.0 looks like: its captures are from 2026-11-04, and three of its visuals are drawn mock-ups or invented data.
- It cannot yet say where Overload runs: the iPhone beta is never mentioned.
- It says something no longer exact ("won't … show your training to anyone") and omits shipped Free features.
- The changelog's empty state says the product hasn't launched.
- The admin overview still names a retired page, and a doc states the wrong discount.
- Nobody has yet run all of 2.0 together, listed what only the owner can check, or written the coordinated release down.

## 3. Scope and non-scope

**In scope:**

- PR 1: BLIZZY clean-up (§8.1).
- PR 2: the landing, the public header, the shared Free list, the changelog's empty state, retiring the photography and drawn mock-ups, the claim ledger tests, pricing and changelog baselines (§8.2 to §8.7).
- PR 3: the demo accounts, the capture script, the screenshots, the social image, the landing baselines (§9).
- PR 4: the regression run, `acceptance.md`, the README status, the milestone (§12 to §14).

**Out of scope:**

- Any in-app screen, server action, endpoint, schema change or migration.
- Stripe, prices, the trial, the free-Pro period, the billing switch (OD-11).
- A public TestFlight link or "Get the iPhone beta" button (OQ-D-3).
- A public 2.0 release note (OQ-D-2).
- Terms of service.
- Building A4c (lb/kg). It is a gate on the release (RD-D-42), not part of D.
- Any Production step.

## 4. What exists (the deltas start here)

| Area | Shipped | D changes |
|---|---|---|
| `app/(marketing)/welcome/page.tsx` | 2026-11 editorial landing: photo hero, drawn `CallCard` and `DayCard`, two `ImmersiveBand`s, `TrendRevealChart`, per-gym photo with invented weights, forced-dark boundary band, plans, CTA | Rewritten to design §5 |
| `components/landing/*` (`immersive-band`, `landing-image`, `product-bits`, `reveal`, `trend-reveal-chart`), `lib/landing/{images,image-manifest}.ts` | Landing-only | Removed, except `Reveal` (moved to `components/marketing/reveal.tsx`, unchanged behaviour) |
| `public/images/landing/*.webp` and `README.md` | Six owner-supplied photos (about 14 MB) | Unreferenced; files kept until OQ-D-1 |
| `lib/marketing/copy.ts` | Landing, pricing and trial words; `BANNED_PHRASES` | Landing words rewritten (§8.3); pricing words unchanged; banned list extended |
| `lib/marketing/screenshots.ts`, `components/marketing/screenshot-frame.tsx` | Six shots, PNG, provenance | New shot ids, WebP, extended provenance (§9.5); frame restyled |
| `components/marketing/marketing-frame.tsx`, `marketing-nav.tsx` | Header with phone menu sheet | Phone header without menu (§8.5); `marketing-nav.tsx` keeps only the md+ links |
| `packages/shared/src/billing/features.ts` `FREE_FEATURES` | 8 lines | 10 lines (§8.2) |
| `app/(marketing)/changelog/page.tsx` | "Overload is almost here" | Empty-state words (§8.6) |
| `app/opengraph-image.png` | 1536 × 1024 glowing wordmark | 1200 × 630 Layered image plus `opengraph-image.alt.txt` (§9.6) |
| `components/admin/overview.tsx`, `app/admin/billing/page.tsx` | BLIZZY-era labels | Neutral labels (§8.1) |
| `e2e/visual/` | gallery, help-public, keyboard | Adds `public-pages.spec.ts` (§11.3) |

## 5. Core concepts

| Concept | Description |
|---|---|
| **Claim** | One public sentence in `copy.ts` that asserts something about the product. Each has one ledger row. |
| **Release dependency** | What must ship to Production with the landing for a claim to be true there: `shipped` (true on Production today), `2.0` (the 2.0 web release), `2.0 + 9x`, `2.0 + 9z`. Recorded in the ledger and in `CLAIM_LEDGER` (a typed constant in `lib/marketing/claims.ts`, PR 2) that tests read. |
| **Demo account** | A dedicated `overload-dev` test account with a fictional identity, created by `npm run dev:test-account` on the capture day. The only account whose screens appear publicly. |
| **Shot** | One capture id (`today`, `spotlight`, `exercise`, `workout`, `history`, `profile`, `help`) with light and dark sources for the phone and/or desktop form, and provenance. |
| **Provenance** | Where a shot came from: `synthetic: true`, `client` (`web` or `ios`), device and width, the source deploy or build, the commit, the capture date, the route. Never an email or user id. |
| **Public surface** | Anything a signed-out visitor, a lifter, or the iPhone app can render: marketing pages, help catalogue, release notes, app UI on both clients. Admin pages are not public surfaces. |

## 6. Data

None. No model, column, enum value, migration or Prisma schema file changes, including comments (RD-D-4).

## 7. The claim ledger

Production status is from the release records as of 2026-12-15. Every 2.0 slice is on staging only.

| # | Section | Claim (abridged) | Source of truth | On Production today | Release dependency |
|---|---|---|---|---|---|
| C1 | Hero | Overload reads each set against your plan and makes the call for every lift | Progression engine, `progression_insights` (Pro; trial gives Pro) | Yes | shipped |
| C2 | Hero | Captures show the Layered Today | A1–A3 | No | 2.0 |
| C3 | Today | Today shows your block's week, the deload week, the workout that's up | A3 block card | No (old Today shows the week strip) | 2.0 |
| C4 | Today | Progress Spotlight: best set on Free, trend and call with Pro | A3 Spotlight (OD-6), A6 rules | No | 2.0 |
| C5 | Call | Ready to go up comes with weight to try and sets that earned it; hold and deload explained | Recommendation and evidence (Pitch 15) | Yes | shipped |
| C6 | Call | Overload never changes your plan or your weights | CLAUDE.md "never write to a Session while logging" | Yes | shipped |
| C7 | Log | Enter weight and reps in the exercise card, last time beside them | A3 inline editor | No (shipped logging card, different form) | 2.0 |
| C8 | Log | Add an exercise to today's workout without changing your plan | A3b | No | 2.0 + 9x |
| C9 | Log | Fix a finished workout from History; nothing deleted or overwritten | Workout Corrections & Recovery | Yes | shipped |
| C10 | Gyms | Machine and cable weights tracked per gym; barbells and dumbbells the same everywhere | `isGymVariable`, baselines | Yes | shipped |
| C11 | Friends | Send a workout or a block; they get a copy, never weights, reps or history | Pitch 27, 27B | Yes | shipped |
| C12 | Friends | Progress cards from a reached goal or a new best set | Pitch 28, A4 | Goal and finished-workout cards yes; the new-best-set shortcut is A4 | 2.0 (the shortcut) |
| C13 | Friends | Your training stays private. You choose what friends see. | 27C defaults, C showcase (OD-16) | Partly: sharing is opt-in; Shown to friends is C | 2.0 + 9z |
| C14 | Friends | Friends see username, display name, bio, and only the three opt-in items, each Only me | C (RD-C-1, RD-C-7 to RD-C-9) | No | 2.0 + 9z |
| C15 | Help | Search in your own words, how-tos with links, replayable tours, the ? in a workout | A5 | No (`/support` on Production) | 2.0 |
| C16 | Boundary | Won't write your program, coach you, or run ads | Product boundaries | Yes | shipped |
| C17 | Boundary | Private by default: nothing you log is shown unless you choose | 27C `9w`, C | Yes (without the C categories) | shipped |
| C18 | Plans | Free list (§8.2) | Shipped Free features | Yes, every line | shipped |
| C19 | Plans | Pro lines from capabilities, no import | `PLAN_CAPABILITIES`, `proFeatures` | Yes | shipped |
| C20 | Plans | Availability line (included for everyone, not on sale, nothing) | Server state via `getMarketingContext` | Yes | shipped |
| C21 | Platforms | Works in any modern browser, phone or desk | The web app | Yes | shipped |
| C22 | Platforms | iPhone app in a private beta for invited testers through TestFlight; not on the App Store | External group "iOS Overload Beta", builds 1.0.0 (3) to (5) | Yes | shipped |
| C23 | Platforms | One account in both; everything you log shows on each | One backend | Yes | shipped |
| C24 | Platforms | Plans and billing are managed on the website | CLAUDE.md "no purchase flow in the app" | Yes | shipped |
| C25 | Closing | Keeps every set; on Pro, progress, hold or deload on your plan at your gym | C1, C10 | Yes | shipped |

**If the release is partial** (a slice is held back), the runbook's release step 8 removes or rewords the claims whose dependency is not in the release before the landing ships. The fallbacks are written into `CLAIM_LEDGER` (`fallback` field) so the change is mechanical:

- without C (no `9z`): C13 becomes "Your training stays private. You choose what to share, and with whom." (architecture §11's wording); C14 is removed.
- without A3b (no `9x`): C8's sentence is removed.
- without A5: the Help section and its six article links are removed with C15. `/help` does not exist on Production without A5 (it is `/support` there), so the header and footer Help links point to `/support`.

The landing ships only as part of the 2.0 web release, so in practice every dependency is met together; the fallbacks exist for a split release.

## 8. Code changes

### 8.1 PR 1 — BLIZZY clean-up

`grep -rn -i blizzy apps/web/src packages/shared/src apps/mobile` on staging `2600b7a1` finds only these. Public means a surface anyone but the owner can render.

| File | Line(s) | Kind | Visible to | Change |
|---|---|---|---|---|
| `apps/web/src/components/admin/overview.tsx` | 74–76 | Admin label | Owner | `label="Creator campaign signups"`, `caption="Historical: recorded until the campaign page closed"` |
| `apps/web/src/app/admin/billing/page.tsx` | 10 (comment), heading "Promotions" | Admin label | Owner | Comment: "promotion-code redemptions". Heading: "Promotion code". Add the caption line from design §9. Keep `{o.promo.code} — {BLIZZY.percentOff}% off Pro for {BLIZZY.durationMonths} months` and the redemptions. |
| `apps/web/src/lib/billing/config.ts` | 29–37 (comment) | Comment | Nobody | Replace "It is promoted only on the creator's /blizzy page, never on the generic pricing or upgrade surfaces." with "Its /blizzy page was retired (OVE-118); the code is entered in Stripe Checkout's promotion-code field, and no public page names it." The constant is unchanged. |
| `apps/web/src/lib/admin/types.ts` | 80 (comment) | Comment | Nobody | "Accounts recorded as signing up from the creator campaign (historical; the page closed in OVE-118)." Field name `fromBlizzy` unchanged. |
| `apps/web/src/lib/admin/overview.ts` | 21, 125 | Data read | Owner (count) | Unchanged: it reads the enum value. |
| `apps/web/src/lib/data/admin/billing.ts` | 5, 254, 277–278 | Data read | Owner | Unchanged: it counts redemptions of the live code. |
| `apps/web/src/lib/billing/screen.ts` | 5, 56–59, 141 | In-app reminder | Accounts recorded with `signup_campaign = blizzy`, only when Subscribe is offered | Unchanged (RD-D-31). |
| `apps/web/src/components/billing/plan-billing.tsx` + `components/marketing/copy-code.tsx` | 17, 337–345 | In-app reminder | Same | Unchanged. |
| `apps/web/prisma/schema.prisma` | 615–619, 649–653, 811 | Enum, column, doc comments | Nobody | Unchanged (RD-D-4). |
| `apps/web/prisma/migrations/9k_signup_campaign/migration.sql` | all | Migration | Nobody | Unchanged. |
| `docs/pipeline/overload-pipeline-prompt-guide.md` | 405 | Doc | Runs | "25% off Pro for three months (the first three monthly payments, or the first annual payment), applied at checkout, capped at 200 redemptions." (matches `BLIZZY.terms` and the checklist) |

**Kept unchanged, explicitly:** the `SignupCampaign.blizzy` enum value and Postgres type `signup_campaign`; migration `9k`; every `profiles.signup_campaign` value; `PromoRedemption` rows; `BillingAccount.promoCode`; the Stripe coupon and promotion code (test and live); the `BLIZZY` constant's fields; the identifiers `BLIZZY`, `fromBlizzy`, `promoReminder`; the test fixtures that use "BLIZZY" as a code string.

**Already clean (verified):** no public page, help article, release note, tour step, shared module or iPhone source names BLIZZY (`tests/unit/blizzy-removed.test.ts`, `marketing-pages.test.tsx` lines 290–303).

**Tests (PR 1):**

- `tests/unit/blizzy-removed.test.ts`, extended:
  - **public surfaces never name it:** no file under `src/app/(marketing)`, `src/components/marketing`, `src/lib/marketing`, `src/components/help`, `packages/shared/src/help`, `packages/shared/src/release-notes`, `packages/shared/src/tour`, `packages/shared/src/billing`, or `apps/mobile/src` matches `/blizzy/i`, apart from an allowlist that is empty today;
  - **the kept things are still there:** `schema.prisma` declares `enum SignupCampaign { blizzy … }`; migration `9k` exists and creates `'blizzy'`; `BLIZZY.code === "BLIZZY"`, `percentOff === 25`, `durationMonths === 3`, `maxRedemptions === 200`;
  - **no admin label names the retired page:** `src/components/admin/**` and `src/app/admin/**` contain no `/blizzy` path string.
- `tests/unit/admin-overview-labels.test.tsx` (new): renders the overview metrics with `fromBlizzy: 3` and asserts the label "Creator campaign signups", the caption, and the value 3; asserts no text matches `/\/blizzy/`.
- `tests/integration/signup-campaign.int.test.ts` stays green unchanged (the reminder still shows for a campaign account only when Subscribe is offered; the overview still counts campaign signups).
- `tests/integration/admin-billing.int.test.ts` stays green (redemption counts).

### 8.2 The shared Free list (PR 2)

`packages/shared/src/billing/features.ts`:

```ts
/** The long Free list for /pricing and the landing (the shipped marketing words). */
export const FREE_FEATURES = [
  "Plans, blocks and sessions, with a plan library",
  "Guided logging, with RIR and bodyweight sets",
  "Wing-It workouts and this week's schedule changes",
  "Full history with a calendar, and fixes to finished workouts",
  "Goals and their progress",
  "Gyms, with machine weights per gym",
  "Cardio log",
  "Friends, shared workouts and blocks, and progress cards",
  "Export and account deletion",
  "No ads, ever",
] as const;
```

- Every line is true on Production today (ledger C18). "Mesocycles" becomes "blocks", the word the app uses.
- `FREE_ALWAYS`, `FREE_ALWAYS_WEB_ONLY`, `PRO_FEATURES`, `proFeatures` and the headings are unchanged.
- `PLANS_SUMMARY.free` becomes "Plans, logging, history, goals, friends and sharing, export. No ads." `PLANS_SUMMARY` is no longer rendered on the landing (the lists are) but stays for the pricing meta description.
- The iPhone does not read `FREE_FEATURES`; no OTA is needed.
- `tests/unit/billing-features.test.ts` is updated to the new list and keeps its "No ads, ever" and no-Pro-words assertions.

### 8.3 Landing words (PR 2)

`lib/marketing/copy.ts` keeps `TRIAL`, `TRIAL_NOTE_TEXT`, `PRICING`, `PRICING_FAQ`, `PRO_FEATURES`, `FREE_FEATURES` and `FINAL_CTA` (body edited per design §5.11, the em dash replaced by a comma). It replaces `HERO.caption`, `DAY_SHOWCASE`, `DAY_PANEL`, `LANDING_SECTIONS`, `IMMERSIVE_BANDS` and `SCREEN_CAPTIONS` with:

```ts
export type LandingSectionId =
  | "today" | "call" | "log" | "gyms" | "friends"
  | "help" | "boundary" | "plans" | "platforms";

export type LandingSection = {
  id: LandingSectionId;
  label: string;          // SectionLabel, uppercase by style, not by text
  title: string;
  pro: boolean;           // the Pro chip beside the label
  paragraphs: readonly string[];
  /** A shipped help article id, or "/help" for the Help home. */
  help: { label: string; article: string } | null;
  /** Ledger rows this section's words carry (lib/marketing/claims.ts). */
  claims: readonly string[];
};

export const HERO = { label, title, body, caption } as const;
export const LANDING_SECTIONS: Record<LandingSectionId, LandingSection>;
export const PRIVACY_LINE = {
  title: "Your training stays private. You choose what friends see.",
  body: "Friends see your username, display name and bio, and only what you turn on: the names of lifts with a new best set, your workout count, or your block's week. Each starts at Only me.",
} as const;
export const GYM_LINE = "Machine weight is kept per gym";
export const CHANGELOG_EMPTY = {
  title: "No public release notes yet.",
  body: "Signed in, you'll find every update to Overload in the app under What's New.",
} as const;
```

The exact strings are design §5. `lib/marketing/claims.ts` (new, pure) exports `CLAIM_LEDGER: readonly { id: "C1" … "C25"; dependency: "shipped" | "2.0" | "2.0 + 9x" | "2.0 + 9z"; fallback: string | null }[]` mirroring §7.

`BANNED_PHRASES` gains: `"app store"` is **not** banned (the platforms sentence negates it); instead `tests/unit/marketing-pages.test.tsx` asserts (RD-D-13, RD-D-19):

- every sentence that contains "App Store" also contains "isn't";
- the rendered landing contains "TestFlight" and "private beta", and no "download", "install", "Get the iPhone", "available on", "Android", "Google Play", "kg", "kilogram", "unit", "photo" (profile photos), "public profile";
- no "plan import" (already banned) and no price string (`$`) on `/` (RD-D-15).

### 8.4 The landing page (PR 2)

`app/(marketing)/welcome/page.tsx` renders design §5 in this order: hero, `today`, `call`, `log`, `gyms`, `friends`, `help`, `boundary`, `plans`, `platforms`, `get-started`.

- **Server component**, as today. `ModeCta` (hero, closing) and `ProAvailability` (Pro card) stream behind skeletons, unchanged.
- **Media:** `ScreenshotFrame` (§9.5) for `today` (pair), `spotlight`, `exercise`, `workout` + `history` (pair at 1024+), `profile`, `help`. A shot whose sources are `null` renders the shipped labelled pending frame (PR 2 ships with every new shot pending; PR 3 fills them).
- **Help links:** a small server component `HelpLink` that takes an article id, resolves its title through `helpArticle(id, "web")` from `@overload/shared/help/catalog`, and renders `/help/<id>`; an unknown id throws at render (and the test catches it first). The label shown is the design's short label, not necessarily the article title.
- **Styling:** Layered utilities only (`bg-canvas`, `bg-surface`, `text-text-secondary`, `bg-primary` …), Layered `Card` from `components/layered/card`, `Button`, `SectionLabel`. No literal color, no `bg-muted/40` bands, no hover translate, no radial blue wash, no grid backdrop (the hero uses the `canvasWash` token).
- **Motion:** `Reveal` (moved from `components/landing/reveal.tsx` to `components/marketing/reveal.tsx`) with its `motion-reduce:` path; nothing else animates.
- **Metadata:** unchanged title and description; the social image is the file convention (§9.6).
- **Removed:** `components/landing/{immersive-band,landing-image,product-bits,trend-reveal-chart}.tsx`, `lib/landing/{images,image-manifest}.ts` and their tests; `recharts` stays a dependency (charts in the app use it).

### 8.5 Public header (PR 2)

`components/marketing/marketing-frame.tsx`:

- md+ unchanged in content: lockup, Pricing, Help, Changelog (Changelog hidden at 768–1023), `ModeCta placement="header"`.
- Below md: lockup and `ModeCta placement="header-compact"` (new placement in `mode-cta.tsx`: the secondary "Sign in" as a text button and the primary as a small primary button; signed in: "Open Overload"; closed: "Sign in"). `SiteMobileNav` and its sheet are removed (RD-D-9).
- `resolveCta` and its rules are unchanged; `tests/unit/marketing-routing-cta.test.ts` gains the `header-compact` placement cases.

### 8.6 Changelog (PR 2)

The empty-state card uses `CHANGELOG_EMPTY`. The list path is unchanged. `tests/unit/public-changelog.test.tsx` asserts the new words and that "almost here" and "launch" no longer appear.

### 8.7 Pricing (PR 2)

No code change beyond the shared Free list. The page is restyled only where it used non-Layered classes (`border-primary/40` → `ring-accent-edge`, `bg-card` → `bg-surface`), with no layout change.

## 9. Screenshots and the social image (PR 3)

### 9.1 The demo accounts

Created on the capture day (the story is anchored to "today"):

```bash
set -a; . apps/web/.env.overload-dev; set +a
npm run dev:test-account -- --email o2-d-demo@example.com --username sam_lifts \
  --profile standard --confirm-ref vdxrmfadikwzodjljbdi --execute
npm run dev:test-account -- --email o2-d-demo-friend@example.com --username jordan_lee \
  --profile standard --confirm-ref vdxrmfadikwzodjljbdi --execute
```

- `standard`: Upper A today, Barbell Bench Press ready to go up, Pro by comp, so calls, trend and Spotlight show.
- The capture script then, signed in as each account **through the app's own UI on the staging preview** (never SQL): sets the display name ("Sam Rivera", "Jordan Lee") and a one-line bio ("Upper/lower, four days a week." / none) in Edit profile; sends and accepts one friend request; sets nothing under Shown to friends (Only me). These are the accounts' own writes on `overload-dev`.
- If a username is taken on `overload-dev` (a previous capture), the script uses `sam_lifts_d` / `jordan_lee_d` and the alt text never names the username.
- No other account appears. Settings, email, account details and admin are never captured.

### 9.2 The web capture script

`apps/web/scripts/marketing-shots/` (new, operator tooling, not shipped):

- `cli.ts`: `npx tsx scripts/marketing-shots/cli.ts --base-url <preview URL> --account o2-d-demo@example.com [--friend o2-d-demo-friend@example.com] [--setup] [--execute]`.
- **Guard (`guard.ts`, unit-tested):** refuses a base URL whose host is `overloadtraining.app`, `www.overloadtraining.app`, or any host Vercel reports as Production; refuses an account email outside the reserved test domains; refuses without `--execute` (dry run prints the plan of captures). It never reads `.env*`.
- **Credentials:** the password is read from `~/.overload-dev/accounts/<email>.txt`, held in memory, typed into the login form, never logged or written elsewhere.
- **Protected preview:** the Vercel `x-vercel-trusted-oidc-idp-token` header, scoped to the preview host, from `vercel env run` in a linked scratch directory (the A6 baseline recipe); the Vercel toolbar is blocked with `page.route`.
- **Captures:** Playwright Chrome, `deviceScaleFactor: 2`, `reducedMotion: "reduce"`, light then dark (`colorScheme`, and the account's appearance left on System). Phone 390 × 844; desktop 1440 × 900. Each capture waits for `document.fonts.ready` and the route's heading, then takes a viewport (not full-page) screenshot so sticky bars sit where a person sees them.
- **States:**

  | Shot | Route and action |
  |---|---|
  | `today` | `/` |
  | `spotlight` | `/`, scroll the Spotlight's section label to 40% of the viewport |
  | `exercise` | `/history/exercises/<Barbell Bench Press id>` |
  | `workout` | Start today's workout (a write by the demo account), log set 1 as 185 × 8, focus set 2 |
  | `history` | `/history` (Workouts) with the most recent finished workout selected |
  | `profile` | `/you` |
  | `help` | `/help` signed in |

- **Output:** PNG to a scratch folder, then `sharp` (a direct dependency of `apps/web`; no new dependency) writes WebP at quality 90 into `public/marketing/screens/o2/`, and the script prints each file's size and dimensions.

### 9.3 Files, sizes and formats

- **Location:** `apps/web/public/marketing/screens/o2/<shot>-<scheme>-<form>.webp`, `form` = `phone` | `desktop`.
- **Sizes:** phone 780 × 1688 (390 × 844 at 2×); desktop 2880 × 1800 (1440 × 900 at 2×). iPhone captures are resized to 780 wide with `sharp`, keeping their aspect ratio.
- **Budget:** at most 400 KB per file (a test reads the bytes). Total about 26 files, under 7 MB.
- **Format:** WebP (sniffed by magic bytes in the test, like `sniffImageType`).
- **Old files:** `public/marketing/screens/*.png` (the 2026-11-04 set) are deleted in PR 3.

### 9.4 iPhone captures

- From the **iOS Simulator** running the staging development build 0.1.0 (4) (runtime 0b2196ff) with the latest staging OTA, signed in as the demo account against staging, light and dark (`xcrun simctl ui booted appearance light|dark`).
- Status bar fixed first: `xcrun simctl status_bar booted override --time 9:41 --batteryState charged --batteryLevel 100 --cellularBars 4 --wifiBars 3 --operatorName ""`.
- States reachable by launch or deep link are captured by the run: `today` (launch), `profile` (`overload-dev://more`), `help` (`overload-dev://more/help`, the A5 route `src/app/(tabs)/more/help`).
- States that need a scroll or a tap (`spotlight`, `workout`) cannot be captured on this Mac's simulator (no GUI input; `overload-visual-review`). For those, the run uses the web phone capture, and the manifest says `client: "web"`; the owner may replace them with simulator or device captures (runbook §2), which need no code change beyond the manifest entry.
- If the simulator or Metro is unavailable during PR 3, every phone shot uses the web phone capture and the iPhone captures move to the owner's list. This is reported, not hidden.

### 9.5 The manifest and the frame

`lib/marketing/screenshots.ts`:

```ts
export type ShotId = "today" | "spotlight" | "exercise" | "workout" | "history" | "profile" | "help";

export type ShotProvenance = {
  synthetic: true;
  client: "web" | "ios";
  /** "web 390 × 844 @2x", "web 1440 × 900 @2x", "iPhone 17 Pro simulator" */
  device: string;
  /** The Vercel preview deployment id, or the EAS build id + OTA group. */
  source: string;
  commit: string;      // the staging commit captured
  capturedOn: string;  // YYYY-MM-DD
  route: string;       // app route or deep link, with ids replaced by <…>
  account: "demo";     // never an email or user id
};

export type Shot = {
  id: ShotId;
  alt: string;
  phone: { light: ShotImage; dark: ShotImage; provenance: ShotProvenance } | null;
  desktop: { light: ShotImage; dark: ShotImage; provenance: ShotProvenance } | null;
};
```

- `ScreenshotFrame` takes `shot` and `form` and keeps the one-`<picture>`, one-download approach: `<source media="(prefers-color-scheme: dark)">` for dark, the light `<img>` with explicit width and height. Phone frames get the radius-36 rim; desktop frames the radius-20 card (design §4).
- `ScreenshotPair` (new, marketing-only) composes a desktop and a phone frame per design §10.
- Captions never say "iPhone" unless `client === "ios"` (RD-D-24); the hero's caption is "Example data from a demo account." in every case.

### 9.6 The social image

- **Approach:** keep the shipped static file convention (`src/app/opengraph-image.png`), replaced (RD-D-20). Add `src/app/opengraph-image.alt.txt` with design §8's alt text. Next.js emits `og:image`, its size and `og:image:alt`; no `twitter-image` file (Twitter/X falls back to `og:image`).
- **Size:** 1200 × 630 PNG, under 300 KB.
- **Production:** `apps/web/scripts/marketing-shots/og.ts` renders `og-template.html` (in the same folder) with Playwright at 1200 × 630, DPR 1: the Layered dark canvas and `canvasWash` read from `packages/shared/src/design/tokens.ts`, the shipped `public/brand/overload-logo.png` lockup (not the glow icon), and the dark desktop `today` capture cropped in a radius-20 frame. Reproducible from the committed captures.
- **Metadata:** `app/layout.tsx` and `publicPageMetadata` are unchanged; `CRAWLABLE_ASSET_PREFIXES` already allows `/opengraph-image` and `/marketing/`.

## 10. Authorization and privacy

- The landing reads no account data; `getMarketingContext` reads only whether an auth session exists, the signup mode and the billing state (unchanged).
- Admin pages keep `requireAdmin()`; PR 1 changes labels only, and the admin privacy boundary (no training content) is unchanged.
- Images: only the two demo accounts, fictional names, no email, no Settings, a fixed status bar. The manifest stores no email or id (the type forbids it; a test checks every provenance object's keys).
- The capture script refuses Production hosts and non-test emails, writes nothing outside `public/marketing/screens/o2/`, `src/app/opengraph-image.png` and a scratch folder, and its only data writes are the demo accounts' own actions through the app's UI on `overload-dev`.
- No analytics, third-party script or tracking is added.

## 11. Testing

### 11.1 Unit (web jest)

- `marketing-pages.test.tsx` (rewritten landing parts):
  - one `h1`; section ids in design §5.12 order; the hero caption;
  - every `LANDING_SECTIONS[*].help.article` resolves with `helpArticle(id, "web")` (and appears in `articlesFor("web")`);
  - the Free card lists exactly `FREE_FEATURES`; the Pro card lists "Everything in Free" then `proFeatures({ client: "web", planImport: false })`;
  - closed mode offers no signup link; signed in offers "Open Overload"; free-Pro period shows "Included for everyone right now"; billing off shows "Not on sale yet"; billing on shows neither and no price;
  - the platforms and truth assertions in §8.3;
  - no BLIZZY (kept);
  - banned phrases, no exclamation marks, no invented numbers or social proof (kept, run over the new copy).
- `marketing-claims.test.ts` (new): every claim id in `LANDING_SECTIONS[*].claims` exists in `CLAIM_LEDGER` and every ledger row is used; every non-`shipped` row has a `fallback` (or `null` meaning "remove the sentence") and that fallback passes the banned-phrase check.
- `marketing-screenshots.test.ts` (replaces the manifest block): every source file exists, is WebP by magic bytes, at most 400 KB, matches its declared width and height; every provenance is `synthetic: true`, `account: "demo"`, has only the declared keys; `client === "web"` shots' alt and caption do not contain "iPhone"; the old PNG directory is gone (PR 3).
- `marketing-routing-cta.test.ts`: the `header-compact` placement.
- `marketing-shots-guard.test.ts` (new, PR 3): the capture guard refuses the Production hosts, a non-test email and a missing `--execute`.
- `og-image.test.ts` (new, PR 3): `opengraph-image.png` is a PNG of exactly 1200 × 630 under 300 KB; `opengraph-image.alt.txt` exists and contains "demo account".
- PR 1 tests (§8.1).

### 11.2 Integration

No new integration test (no server change). The full suite runs in PR 4 (§12).

### 11.3 Visual

`e2e/visual/public-pages.spec.ts` (new), on the eight width × scheme projects of `playwright.visual.config.ts`:

- `/` (signed out, rewritten to `/welcome`), full page: `landing-<project>.png`;
- `/pricing`, full page: `pricing-<project>.png`;
- `/changelog`, full page: `changelog-<project>.png`.
- Masks: every element with `data-visual-mask` (the `ModeCta` parts and `ProAvailability`), so a baseline does not depend on the deployment's signup mode or billing state (RD-D-37). Those states are covered by unit tests.
- Threshold `maxDiffPixelRatio: 0.01` (screens).
- Pricing and changelog baselines are committed in PR 2; the landing baselines in PR 3, after the captures, so the landing is never baselined with pending frames.
- **Regenerated from the Vercel preview** of each PR's branch, not a local build (the A6 recipe: linked scratch directory, OIDC header, toolbar blocked, `--update-snapshots=all`, `SNAP_ROOT` pointing at the repo), and each new image is opened beside the preview frame before commit.

## 12. Full regression and acceptance preparation (PR 4)

### 12.1 The automated run

On the final `staging` head after PR 3 merges, from a clean checkout, in this order (the integration suite alone, because it times out when run beside builds):

| # | Check | Command | Covers |
|---|---|---|---|
| R1 | Format | `npm run format:check` | everything |
| R2 | Lint | `npm run lint` | all workspaces |
| R3 | Typecheck | `npm run typecheck` | all workspaces |
| R4 | Unit (web, shared, workspace boundaries) | `npm test -w @overload/web` and `node scripts/workspace-boundaries.mjs` | guards, tokens, icons, help, tours, entitlements, social privacy, marketing |
| R5 | Unit (iPhone) | `npm test -w @overload/mobile` (re-run alone if a `renderRouter` suite times out) | native screens, words, purchase-word guard, fingerprint inputs |
| R6 | Integration and isolation | `npm run test:integration` (embedded Postgres, about 8 minutes) | isolation suite, mobile API registry, logging integrity, A3b, A4b, B, C |
| R7 | Build | `npm run build` | the web production build and `check-client-bundle.mjs` |
| R8 | Visual | the public-pages, gallery, help-public and keyboard specs against the staging Vercel preview, without `--update-snapshots` | Layered screens and public pages at 8 projects |
| R9 | e2e | `npm run test:e2e` (local production build, unroutable database) | auth redirects, public routing |

Each result is recorded in `acceptance.md` with the commit, the date and the counts. A failure is fixed in PR 4 (or a follow-up PR) before the report says passed; a check that was not run is reported as not run.

### 12.2 The regression checklist (A1 to D, both clients)

| Slice | Automated (where) | Owner device or browser only (unverified until run) |
|---|---|---|
| A1 Design system | `design-tokens`, `layered-design-system`, `contrast-mode`, `button-no-glow` (web); `layered-primitives`, `button-no-shadow-guard`, `button-contrast` (iPhone); gallery baselines | Geist and tokens on a device in both appearances; Reduce Transparency solid glass |
| A2 Navigation | `navigation.test.ts`, `help-nav` (web); `navigation-a2`, `shell` (iPhone) | Five tabs on iPhone and phone web; rail at 768; back and deep links on device |
| A3 Today and workout | `workout-set-editor`, `workout-shared`, `workout-summary-page`, `spotlight-web`, `spotlight-shared` (web); `keyboard-and-next`, `spotlight`, `summary`, `device-acceptance` (iPhone); `mobile-workout-loop.int` | Inline editor, steppers, swipe, haptics, keyboard on a device (A3 runbook) |
| A3b Add exercise | `planned-add-exercise.int`, `logging.int` isolation | A3b runbook §2 |
| A4b Plan builder | `mobile-plan-builder.int`, `plan-builder` (iPhone) | Building and editing a block on a device |
| A4 Supporting screens | `history-layered-ui`, `goals-layered-ui`, `settings-layered-ui`, `cards-sharing-layered` (web); `history-exercises`, `goals-layered`, `plan-this-week` (iPhone) | History, Plan, Goals, Settings, cards on a device |
| A5 Help | `help-*` (web, 20 suites); `help`, `help-routes`, `contextual-help`, `invitation` (iPhone); `mobile-tour*.int`, `invitation.int`; help-public baselines | Help sheet over a workout, tours, the 2.0 invitation once |
| A6 Entitlement and accessibility | `entitlement-states`, `entitlement-copy`, `plan-check`, `fail-closed.int`, `free-pro-period.int`, `billing-gating.int` (web); `fail-closed`, `iphone-a11y`, `iphone-words`, `gate` (iPhone); keyboard visual spec | VoiceOver, Dynamic Type, Reduce Motion, Increase Contrast on a device; keyboard pass on desktop browsers |
| B Profile and friends | `profile-*`, `social-*` (web); `profile`, `friends-profile`, `social` (iPhone); `profile-summary.int`, `friend-canary.int`, `send-to-person.int`, `social.int` | Profile and friends with two accounts on device and browser |
| C Granular privacy | `social-privacy-guards`; `showcase` (iPhone); `friend-showcase.int`, `visibility.int`, `profile-visibility-migration.int` | C runbook §2 (two accounts, every category) |
| D Landing | §11 unit tests; public-pages baselines | The landing on a real phone browser and desktop, light and dark; the OG image in a link preview (runbook §2) |

### 12.3 `acceptance.md`: the final report (brief §13)

`acceptance.md` (new in PR 4, in this folder) answers the brief's thirteen items in order, each with links to the PRs, specs and evidence, and nothing it did not check:

1. Updated design skills and `CLAUDE.md` guidance (Phase 0, C's amendment).
2. The Layered tokens and component inventory (A1; the gallery baselines).
3. Navigation and screen redesigns (A2, A3, A4), with the references compared.
4. Workout improvements and planned-workout Add exercise (A3, A3b).
5. Profile, Friends and granular privacy status (B, C; security reviews 1 and 2).
6. Help Center and onboarding coverage (A5: articles, tours, contextual entry points, the invitation).
7. Free/Pro verification results (A6; the entitlement-state tests; the landing lists).
8. Landing-page updates (D: sections, ledger, screenshots, OG image).
9. Migration requirements: `9x` (A3b, on `overload-dev`), `9y` (A4c, **not built**), `9z` (C, on `overload-dev`), the order caveat.
10. Staging web deployment and iPhone build and OTA details (the staging deploy, dev build 0.1.0 (4), the latest staging OTA group per slice).
11. Test results (§12.1 table), independent reviews, accessibility checks.
12. Remaining device-only acceptance steps (§12.2's right column, merged with each slice's runbook).
13. Unresolved risks and follow-ups (the open owner decisions from every slice, A4c, the timing channels, the `account.db` relation-traversal follow-up, the 27B-era Production privacy text).

It ends with "Production promotion is not authorized; see runbook §3." The runbook holds the owner's steps; `acceptance.md` holds the evidence (RD-D-40).

### 12.4 Status updates

PR 4 sets the README's D row to done on staging, and updates the milestone description.

## 13. The coordinated release (documented, not started)

The full steps and gates are in [runbook.md](runbook.md) §3 and §4. In short: the owner approves Production; A4c is built or its requirement waived (RD-D-42); every slice's device checks pass; a release branch from `main` carries the approved 2.0 commits; the app-config minimum version is raised to 1.0.0 (3); a backup is taken; `9x`, `9y` (if A4c ships) and `9z` apply in name order; the web release deploys; the release notes are re-dated; the privacy policy goes live; App Store privacy answers are reviewed; a new TestFlight build carries the 2.0 iPhone UI (RD-D-43); Production OTAs then target that build's runtime; `main` syncs back into `staging`.

## 14. Backward compatibility, OTA and build impact

- No API, schema or iPhone change. Installed iPhone builds are unaffected.
- No OTA. No development build.
- The landing's iPhone wording is true for builds 1.0.0 (3) to (5) and for a future 2.0 TestFlight build alike.

## 15. Slicing and gates (reviewable PRs into `staging`)

| PR | Scope | Tests | Review | Gate to merge |
|---|---|---|---|---|
| 1 | BLIZZY clean-up (§8.1) and the pipeline-guide correction | §8.1 | Independent reviewer agent: privacy of admin labels, nothing kept was touched | lint, typecheck, format, unit, build |
| 2 | Landing, header, Free list, changelog, retirements, claims (§8.2–§8.7) | §11.1, pricing and changelog baselines | Independent review + `overload-visual-review` against the preview at 8 projects | as PR 1, plus the visual run on the PR's preview |
| 3 | Demo accounts, capture script, screenshots, OG image, landing baselines (§9) | §11.1 (PR 3 items), §11.3 | Independent review of every image for personal data and truth | as PR 2 |
| 4 | Regression run, `acceptance.md`, README, milestone (§12) | §12.1 full run | Independent review of the report against the evidence | the full suite green |

PR 2 may merge before PR 3: the landing then shows labelled pending frames on staging until PR 3, never a mock-up.

## 16. Visual acceptance references

- The landing, the header, the changelog empty state, the OG image and the admin labels: [preview.tsx](preview.tsx) (no approved board exists; RD-D-6).
- Each capture must match the board of the screen it shows (design §7): `p3w-dToday-*`, `r3c-today-*`, `p3t-today-*`, `p3t-todayScroll-*`, `p3x-spotlight-*`, `p3p-historyEx-*`, `r3c-workout-*`, `p3w-dHistory-*`, `p3s-me-*`, `p3h-help-*`.
- The Free and Pro list words: `p3e-dBilling-*`.
- Screenshot baselines: `e2e/visual/__screenshots__/public-pages.spec.ts/{landing,pricing,changelog}-{390,768,1024,1440}-{light,dark}.png`.

## 17. Acceptance criteria

1. No public surface (marketing pages, help, release notes, tours, shared billing words, iPhone source) names BLIZZY; the admin overview reads "Creator campaign signups"; the enum, migration `9k`, the data and the `BLIZZY` constant are unchanged; the campaign reminder still shows only to campaign accounts when Subscribe is offered.
2. The landing renders design §5 in order at 390, 768, 1024 and 1440 px, light and dark, matching the preview and the committed baselines.
3. Every claim on the landing has a ledger row with a dependency, and every non-shipped claim has a fallback.
4. The iPhone is described as a private TestFlight beta for invited testers, with no install link, no App Store claim and no Android line.
5. The privacy line reads "Your training stays private. You choose what friends see."
6. The Free list is the ten shipped lines; the Pro list is the capability lines without import; no price appears on the landing; availability comes from the server state.
7. Six Help links resolve to web articles, and the Help section links `/help`.
8. Every screenshot is a WebP capture of the demo account with provenance, within budget; no real account, email or Settings screen appears.
9. The social image is a 1200 × 630 PNG from the committed script, with alt text and no glow.
10. The phone header has no menu button.
11. The changelog's empty state no longer says the product hasn't launched.
12. `acceptance.md` answers the brief's thirteen items with evidence, and the runbook lists every Production gate and step; nothing in Production changed.

## 18. Explicit non-goals

- A store listing, a public TestFlight link, a waitlist, a newsletter.
- Video, animation beyond the reveal, carousels.
- Changing any app screen, help article, tour or release note.
- Changing pricing logic, billing, entitlements or the free-Pro period.
- Renaming BLIZZY identifiers or data.

## Resolved Decisions

| # | Decision | Rationale and authority |
|---|---|---|
| RD-D-1 | Folder `o2-d-landing-integration/`; the milestone description tracks progress; commits cite "(O2-D)". | README RD-1; Linear at its issue limit (B and C precedent). |
| RD-D-2 | **Client scope: web.** The iPhone is photographed only: no code, no OTA, no build. | README slice table ("D … Web"); brief §12. |
| RD-D-3 | **No capability and no gating change.** The landing describes capabilities; the server enforces them as shipped. | OD-11; CLAUDE.md plans rules. |
| RD-D-4 | **No schema file edit at all**, not even the `///` comments that mention `/blizzy` (they are true history), so PR 1 cannot touch migrations or the generated client. | Brief §10 "Preserve … database enum values"; stop condition 4. |
| RD-D-5 | **Four PRs**, in order 1 → 2 → 3 → 4, each with its own tests and independent review. | Brief §11 "Do not combine everything into one enormous unreviewed PR"; README RD-10. |
| RD-D-6 | **No approved board draws the landing**, so this phase's preview is its visual contract; the captures inside it must match their own boards. | README visual references list; `overload-ui-design` pipeline mode. |
| RD-D-7 | **Body text 17/26 on public pages** (the `body` role's family at a reading size), `title1` section titles, a 48/56 hero (36/42 on phones). | Design contract §3 roles; long-form public reading; Pitch 20 used 17/18 px body. |
| RD-D-8 | **Eleven sections in architecture §11's order**, with "Today in one look" taking the Spotlight capture. | Architecture §11 "Revised structure" (approved). |
| RD-D-9 | **No menu button on the public phone header**: lockup, Sign in, primary; the other links live in the footer and the page. | OD-3's "no menu button" applied to public pages for one phone pattern; the header fits at 390 px. |
| RD-D-10 | **Retire the photography, the drawn panels (`DayCard`, `CallCard`, `LastTimeChip`, `GymWorkingWeight`) and the invented trend chart**; delete their code; keep the photo files on disk until the owner decides (OQ-D-1). | Brief §10 "Screenshots using the approved new UI"; owner's "prefer real captures over mockups"; architecture §11 lists no photography; deleting owner-supplied assets is not needed for correctness. |
| RD-D-11 | **The words in design §5 are final drafts** in `copy.ts`, each tied to the ledger; the owner may change wording in PR 2's review without changing claims. | CLAUDE.md "decide, don't ask"; Pitch 20 OQ-2 precedent. |
| RD-D-12 | **Architecture §12 question 12 answered for the words only:** the page names the iPhone app as a private TestFlight beta; **no "Get the iPhone beta" button**, because the external group "iOS Overload Beta" is invite-only and there is no public link to offer. | Architecture §11 made the button conditional on the owner; brief §10 "Actual iPhone TestFlight beta wording"; release notes `2026-11-30-overload-on-iphone` ("private iPhone beta for invited testers"). |
| RD-D-13 | **iPhone wording:** "An iPhone app is in a private beta for invited testers through Apple's TestFlight. It isn't on the App Store." No store badge, no "yet", no Android. Matches Help `iphone-and-web`. | OD-12; architecture §11 "Android is not promised"; the help article's shipped wording. |
| RD-D-14 | **Privacy line** "Your training stays private. You choose what friends see.", with a sub-line naming exactly C's three categories and Only me. Replaces "won't … show your training to anyone". | Phase C (OD-16); architecture §11 "a promise the product no longer keeps"; Help `what-friends-can-see`. |
| RD-D-15 | **No price on the landing.** Prices stay on `/pricing` with their billing states; the landing shows the availability line and "See pricing". | Fewer billing states to keep true; brief §10 "Free/Pro feature presentation"; no countdowns or dark patterns. |
| RD-D-16 | **Per gym has no image**; one line quotes the workout card's own words. | No real capture shows two gyms side by side without staged writes; invented numbers are what RD-D-10 retires. |
| RD-D-17 | **The Free list gains the shipped Free features** (ten lines), in the shared constant, so `/pricing` changes with it. Every line is on Production today. | Architecture §11 "The Free list omits shipped features"; A6 RD-A6-2 one shared list. |
| RD-D-18 | **Pro lines from `proFeatures({ client: "web", planImport: false })`**, keyed by capability; import never listed. | A6; plan import off in Production; `BANNED_PHRASES` "plan import". |
| RD-D-19 | **Nothing unshipped is advertised:** no lb/kg (A4c not built), Android, profile photos, Public profiles, store; tests ban them. | Brief §10 "never advertises unshipped functionality"; OD-9; A4c status. |
| RD-D-20 | **OG image: keep the static file convention** (`opengraph-image.png` plus `.alt.txt`) at 1200 × 630, rather than `next/og`. | The existing approach; no runtime rendering or font loading needed for one image. |
| RD-D-21 | **The OG image is composed by a committed Playwright script** from tokens, the shipped logo PNG and a real capture: reproducible, no new dependency. | Brief "reproducibly"; CLAUDE.md library rule. |
| RD-D-22 | **Captures are committed as WebP (quality 90) through `sharp`**, a direct dependency already; 2× pixel density; at most 400 KB each; the plain `<picture>` mechanism stays. | Smaller than PNG at 2×; no image service needed; Pitch 20 review findings 3 and 4. |
| RD-D-23 | **New captures live in `public/marketing/screens/o2/`**; the 2026-11-04 PNGs are deleted in PR 3. | They show the retired UI; repository assets, not data. |
| RD-D-24 | **A caption or alt text says "iPhone" only for an iPhone capture** (`client: "ios"`); a web phone capture stands in for interaction-only iPhone states and is captioned neutrally. | Brief "Ensure marketing never advertises …"; `overload-visual-review` (the simulator cannot tap). |
| RD-D-25 | **Two dedicated demo accounts** (`o2-d-demo@example.com` "Sam Rivera" `sam_lifts`; `o2-d-demo-friend@example.com` "Jordan Lee" `jordan_lee`), `standard` story, Pro comp, created on the capture day; the names are the design vocabulary's fictional ones. | Owner rule "only a dedicated demo account"; `overload-ui-design` mock vocabulary; dev-test-account rules. |
| RD-D-26 | **Web captures come from the Vercel preview of PR 3's branch** (staging, `overload-dev`), never a local build against another database and never Production. | Owner "web captures … through the Vercel preview"; CLAUDE.md environments. |
| RD-D-27 | **iPhone captures from the simulator** on the staging development build, status bar overridden; deep-link states by the run, tap states by the owner or the web fallback. | `overload-visual-review`; verification honesty. |
| RD-D-28 | **The capture script refuses Production hosts and non-test emails**, reads the password file without printing it, and writes only to the shot folder, the OG file and scratch. | Second-invariant-style tooling guards (demo seed, QA fixture precedent). |
| RD-D-29 | **Provenance gains `client`, `device`, `source`, `commit`, `account: "demo"`**, never an email or id. | Pitch 20 RD-19 provenance; personal-data rule. |
| RD-D-30 | **Admin labels:** "Creator campaign signups" with "Historical: recorded until the campaign page closed"; billing heading "Promotion code" with a historical caption; the code, terms and redemption counts stay. | Brief §10 "Rename outdated admin labels to neutral historical terminology where safe"; the code is a valid discount whose live facts the owner needs. |
| RD-D-31 | **The in-app BLIZZY reminder stays** for accounts recorded from the campaign, only when Subscribe is offered (never while billing is off or the free-Pro period is on). It is not public, it points to a valid discount, and "Stripe shows whether it applies" stays true if the code ends. | Brief §10 removes *public-facing* language and preserves "existing valid discounts"; OD-12; architecture §12 question 11 left it to the owner (OQ-D-6). |
| RD-D-32 | **Identifiers stay** (`BLIZZY`, `fromBlizzy`, `promoReminder`, the enum); only words a person reads change. | Renames are churn with no reader; tests and data pin them; "Nothing that is shipped stops working". |
| RD-D-33 | **Correct the pipeline guide** (50% → 25% for three months); historical pitch docs stay as written; no planning doc needs a change for BLIZZY. | Architecture §11 "Correct the docs to match the code"; CLAUDE.md "Do not edit `docs/planning/`" (the checklist already says 25%). |
| RD-D-34 | **Extend the BLIZZY guards** to every public surface, including the iPhone source and shared content, and pin what is kept. | Architecture §11 "Tests that guard the removal: keep"; first-run regression safety. |
| RD-D-35 | **Changelog empty state** "No public release notes yet." / "Signed in, you'll find every update to Overload in the app under What's New."; no public entry in D (OQ-D-2). | Signup is open, so "almost here … launch" is false; making an entry public is an owner choice at release. |
| RD-D-36 | **Visual baselines** in a new `public-pages.spec.ts` at the eight projects; pricing and changelog in PR 2, landing in PR 3; regenerated from the Vercel preview. | README RD-8; owner "Visual baselines are regenerated from the Vercel preview". |
| RD-D-37 | **Mask the server-resolved parts** (CTA and availability) in baselines; their states are unit-tested. | Baselines must not depend on a deployment's env; `overload-visual-review` "masks for anything … that can't be fixed". |
| RD-D-38 | **Motion:** keep `Reveal` with its reduce path; remove hover lifts, the grid backdrop and the blue radial wash (use `canvasWash`). | Layered restraint; OD-15; design contract §8. |
| RD-D-39 | **No guidance changes** (tour, What's New, help articles): D changes no in-app surface a lifter uses; the admin is the owner's. | CLAUDE.md guidance rule applies to visible changes in the app; `overload-onboarding`. |
| RD-D-40 | **The brief §13 report is `acceptance.md`**, written in PR 4; the runbook holds only the owner's steps. | The report is evidence for the owner to read; the runbook is what the owner does (CLAUDE.md "the only run document is the runbook" concerns run reports; this file is a pitch deliverable the brief requires). |
| RD-D-41 | **PR 4 runs the full suite on the final staging head** (§12.1), the integration suite alone; every check not run is reported as not run. | CLAUDE.md verification honesty; memory: integration times out beside builds. |
| RD-D-42 | **A4c is a release gate.** `CLAUDE.md` makes A4b and A4c "both required before its Production promotion"; A4c is not built (draft spec, no `9y`). The release waits for A4c (preview, owner approval, migration review, `9y`) or a written owner waiver. The landing never mentions units either way. | CLAUDE.md status paragraph; README A4c row; brief §12. |
| RD-D-43 | **The 2.0 iPhone UI needs a new TestFlight build**: A1 added a native module (`react-native-svg`) and bundled fonts, so Production runtimes of builds 1.0.0 (3) to (5) cannot take the 2.0 bundle by OTA. Production OTAs after the release target the new build's runtime; old builds keep their UI and words. | README RD-4, RD-5; design contract §12; C runbook §3 item 1. |
| RD-D-44 | **Re-dating:** every provisional 2.0 note (`2026-12-08-add-exercise-any-workout`, `2026-12-09-iphone-plan-builder-spotlight`, `2026-12-09-every-lift-in-history`, `2026-12-09-help-and-guides` with `OVERLOAD_2_NOTE_ID`, `2026-12-10-clearer-free-and-pro`, `2026-12-14-your-profile-and-friends`, `2026-12-15-choose-what-friends-see`) moves to the Production day, id with date; the A5 note's date is the invitation cutover. | Each note's own comment; A5 RD-A5-38; C runbook §5. |
| RD-D-45 | **The README D row and the milestone** are updated in PR 4; this docs PR sets the milestone plan. | README status table practice. |
| RD-D-46 | **CTA rules unchanged:** `resolveCta` (public, invite, closed, signed in) and the trial note stay; only a compact header placement is added. | Pitch 20 RD-5/RD-6; CLAUDE.md signup rules (the invite path is legacy and untouched). |
| RD-D-47 | **Public header gains Help** at md+ (Pricing · Help · Changelog). | Brief §10 "Help Center links"; OD-4 Help in desktop navigation. |
| RD-D-48 | **Landing metadata unchanged** except the social image; `SITE_DESCRIPTION` stays true. | Smallest change; the description makes no 2.0 claim. |

## Open Questions

Each is also in the owner notes (runbook §5). None blocks PR 1 to PR 4: each has a default.

- **OQ-D-1 — Landing photos.** Delete the six `public/images/landing/*.webp` (about 14 MB) and their README now that nothing references them? Default: keep them in the repository, unreferenced.
- **OQ-D-2 — A public 2.0 release note.** Publish one `audience: "public"` entry on release day so `/changelog` is no longer empty? Default: no. A draft is in runbook §4.
- **OQ-D-3 — Public TestFlight.** Open a public TestFlight link and add a "Get the iPhone beta" button? Default: no; the page states the private beta only.
- **OQ-D-4 — A4c.** Build A4c before the 2.0 release, or waive the `CLAUDE.md` requirement in writing (RD-D-42)?
- **OQ-D-5 — Copy.** Approve the landing words in design §5 (or edit them in PR 2's review).
- **OQ-D-6 — The BLIZZY reminder.** Keep the in-app reminder for campaign accounts (default), or remove it now?

## Owner notes: upstream amendments

Runs don't edit `docs/planning/`. For the owner:

- `docs/planning/pitch-roadmap.md`: the Overload 2.0 rows (README RD-1) include D.
- `docs/planning/prd.md`: the public landing's feature description (Pitch 20) could note the iPhone beta and the privacy line; no acceptance criterion changes.
- `CLAUDE.md`: no change is needed for D. (The status paragraph will need its Overload 2.0 sentence updated at release.)

## Future considerations

- A public TestFlight link or store listing changes C22 and the platforms section together.
- When A4c ships and is released, the landing may mention units, with a ledger row.
- If Public profiles are ever approved (C RD-C-11 says no), C13 and C14 change with them.
- A terms page joins the footer when one is written.
