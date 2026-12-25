# Overload 2.0 · D — Landing & Integration (spec)

**Version:** 1.0 (2026-12-15; review fixes of #525 recorded as RD-D-49 to RD-D-72 and amendments; PRs 1 to 4 add RD-D-73 to RD-D-118)
**Status:** Done on `staging`: docs (#525), BLIZZY clean-up and usernames (#526), landing (#527; the Help sentence by staging OTA bf83cea2), screenshots and OG image (#528), and the regression run and Closeout (#529) merged. Owner device and browser checks are pending (spec Closeout item 12). Production not approved (runbook §3 gates G1–G13, including A4c and OQ-D-9).
**Linear:** milestone "Overload 2.0 — D Landing & Integration" (id `32e35df8-2205-4bb1-b3de-d899b20c44a3`) in project Overload V1. The workspace is at its free-plan issue limit, so no issue exists; the milestone description tracks progress and commits cite "(O2-D)".
**Pitch:** [pitch.md](pitch.md). **Design:** [design.md](design.md). **UI preview:** [preview.tsx](preview.tsx) (the landing's visual contract; read it before any UI work). **Runbook:** [runbook.md](runbook.md).
**Program:**

- [../README.md](../README.md) (OD-1, OD-11, OD-12, OD-14, OD-15, OD-16; RD-1 to RD-10; the status table);
- [../program-brief.md](../program-brief.md) §10, §11 Phase D, §12, §13;
- [../phase-3-architecture.md](../phase-3-architecture.md) §9, §11 (landing brief and CODE BLIZZY leftovers), §12 questions 11 and 12, §13 coordinated release;
- the shipped specs it builds on: Pitch 20 Public Landing Page & Changelog (claim ledger, `resolveCta`, the screenshot manifest, the demo seed), OVE-112 and OVE-118 (BLIZZY placement and the retired `/blizzy` page), OVE-266 (the free-Pro period), Overload 2.0 A5 (the help catalogue, public `/help`), A6 (the shared Free and Pro lists, `proFeatures`), C (the privacy wording, runbook §3 to §5).

**Client scope:** web (public pages and the admin area), plus one shared Help sentence (`iphone-and-web`, RD-D-50) that the iPhone shows after a staging OTA. No native code and no development build. By default every phone image is a web capture (RD-D-59).
**Capability:** none. Public pages are open to everyone and nothing is gated; enforcement is unchanged.
**Migration:** none. **Server change:** one, in PR 1: a username *change* to a name signup reserves is refused (RD-D-52). **Production:** not authorized. **Billing:** no change (OD-11).

## 1. Summary

D finishes Overload 2.0 on staging. It redesigns the public landing page in the Layered language with words that are true, removes the last legacy campaign wording from what anyone but the owner can see, replaces the screenshots and the social image with reproducible captures of a seeded demo account, and prepares the acceptance pack: one regression pass across A1 to C on both clients, the owner's device-only list, the final report the brief asks for (§13) as this spec's Closeout, and the coordinated Production release written down as gated owner steps.

The core abstraction is the **claim ledger** (§7): every public sentence lives in `lib/marketing/copy.ts`, and each one maps to the feature that makes it true, its Production status today, and the **release dependency**: the 2.0 slice (and migration) that must ship in the same Production release for the sentence to stay true. Tests read the copy module and the rendered pages, so a claim cannot drift without a test or a ledger change.

"Working" means: the landing at 390, 768, 1024 and 1440 px in light and dark matches the preview and its baselines; no public surface names BLIZZY while the enum, data and discount are untouched; every image comes from the demo account through a committed script, carries no metadata, and shows no real person; and the Closeout and the runbook let the owner run the whole release without guessing.

## 2. Problem

- The site cannot yet show what Overload 2.0 looks like: its captures are from 2026-11-04, and three of its visuals are drawn mock-ups or invented data.
- It cannot yet say where Overload runs: the iPhone beta is never mentioned.
- It says something no longer exact ("won't … show your training to anyone") and omits shipped Free features.
- The changelog's empty state says the product hasn't launched.
- The admin overview still names a retired page, and a doc states the wrong discount.
- Nobody has yet run all of 2.0 together, listed what only the owner can check, or written the coordinated release down.

## 3. Scope and non-scope

**In scope:**

- PR 1: BLIZZY clean-up (§8.1) and the username-change refusal (§8.9).
- PR 2: the landing, the public header, the shared Free list, the changelog's empty state, retiring the photography and drawn mock-ups, the claim ledger tests, pricing and changelog baselines, and the `iphone-and-web` Help sentence (§8.2 to §8.8).
- PR 3: the demo accounts, the capture script, the screenshots, the social image, stripping metadata from the shipped web PNGs, the landing baselines (§9).
- PR 4: the regression run, the Closeout (this spec and PR 4's description), the README status, stale slice status lines, the Help & guides note's interim words (RD-D-61), the milestone (§12 to §14).

**Out of scope:**

- Any in-app screen, endpoint, schema change or migration. The only server change is §8.9; the only shared-content change is §8.8.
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
| `e2e/visual/` | `design-system.spec.ts` (the gallery), `help-public.spec.ts`, `keyboard.spec.ts` | Adds `public-pages.spec.ts` (§11.3) |
| `packages/shared/src/help/articles/getting-started.ts` `iphone-and-web` | "Plans and billing are managed on the Overload website." | One sentence (§8.8) |
| `lib/accounts/profile.ts` `updateProfile` | A username change is refused only for route names (`find`, `blocked`; RD-B-93) | Also refused for every name signup reserves (§8.9) |
| `public/brand/*.png`, `src/app/{icon,apple-icon}.png` | Carry a C2PA (`caBX`) chunk | Chunk removed, pixels unchanged (§9.7) |

## 5. Core concepts

| Concept | Description |
|---|---|
| **Claim** | One public sentence in `copy.ts` that asserts something about the product. Each has one ledger row. |
| **Release dependency** | What must ship to Production with the landing for a claim to be true there: `shipped` (true on Production today), `2.0` (the 2.0 web release), `2.0 + 9x`, `2.0 + 9z`. Recorded in the ledger and in `CLAIM_LEDGER` (a typed constant in `lib/marketing/claims.ts`, PR 2) that tests read. |
| **Demo account** | A dedicated `overload-dev` test account with a fictional identity and a username in the `overload` prefix that public signup and (after §8.9) a username change both refuse, created by `npm run dev:test-account` on the capture day. The only account whose screens appear publicly. |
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
| C2 | Hero | Captures show the Layered Today | A1–A3 | No | 2.0 (inseparable) |
| C3 | Today | Today shows your block's week, the deload week, the workout that's up | A3 block card | No (old Today shows the week strip) | 2.0 (inseparable) |
| C4 | Today | Progress Spotlight: best set on Free, trend and call with Pro | A3 Spotlight (OD-6), A6 rules | No | 2.0 (inseparable) |
| C5 | Call | Ready to go up comes with weight to try and sets that earned it; hold and deload explained | Recommendation and evidence (Pitch 15) | Yes | shipped |
| C6 | Call | Overload never changes your plan or your weights | CLAUDE.md "never write to a Session while logging" | Yes | shipped |
| C7 | Log | Enter weight and reps in the exercise card, last time beside them | A3 inline editor | No (shipped logging card, different form) | 2.0 (inseparable) |
| C8 | Log | Add an exercise to today's workout without changing your plan | A3b | No | 2.0 + 9x |
| C9 | Log | Fix a finished workout from History; nothing changes until you save, and nothing is deleted (RD-D-49) | Workout Corrections & Recovery (`saveWorkoutEdits` applies the whole draft on save, never deletes) | Yes on the web; on iPhone from build 1.0.0 (5), which reaches testers only after the owner's App Store Connect steps (#460) | shipped (the sentence names no client) |
| C10 | Gyms | Machine and cable weights tracked per gym; barbells and dumbbells the same everywhere | `isGymVariable`, baselines | Yes | shipped |
| C11 | Friends | Send a workout or a block; they get a copy, never weights, reps or history | Pitch 27, 27B | Yes | shipped |
| C12 | Friends | Progress cards from a reached goal or a new best set | Pitch 28, A4 | Goal and finished-workout cards yes; the new-best-set shortcut is A4 | 2.0 (A4) |
| C13 | Friends | Your training stays private. You choose what friends see. | 27C defaults, C showcase (OD-16) | Partly: sharing is opt-in; Shown to friends is C | 2.0 + 9z |
| C14 | Friends | Friends see username, display name, bio, and only the three opt-in items, each Only me | C (RD-C-1, RD-C-7 to RD-C-9) | No | 2.0 + 9z |
| C15 | Help | Search in your own words, how-tos with links, replayable tours, the ? in a workout | A5 | No (`/support` on Production) | 2.0 (A5) |
| C16 | Boundary | Won't write your program, coach you, or run ads | Product boundaries | Yes | shipped |
| C17 | Boundary | Private by default: nothing you log is shown unless you choose | 27C `9w`, C | Yes (without the C categories) | shipped |
| C18 | Plans | Free list (§8.2) | Shipped Free features | Yes, every line | shipped |
| C19 | Plans | Pro lines from capabilities, no import | `PLAN_CAPABILITIES`, `proFeatures` | Yes | shipped |
| C20 | Plans | Availability line (included for everyone, not on sale, nothing) | Server state via `getMarketingContext` | Yes | shipped |
| C21 | Platforms | Works in any modern browser, phone or desk | The web app | Yes | shipped |
| C22 | Platforms | iPhone app in a private beta for invited testers through TestFlight; not on the App Store | External group "iOS Overload Beta": builds 1.0.0 (3) and (4) available to testers; 1.0.0 (5) uploaded, available after the owner's App Store Connect steps and its What's New in open release PR #460 (RD-D-70) | Yes (true with (3) and (4) alone; the sentence names no build) | shipped |
| C23 | Platforms | One account in both; everything you log shows on each | One backend | Yes | shipped |
| C24 | Platforms | Your Free or Pro plan and billing are managed on the website (RD-D-50) | CLAUDE.md "no purchase flow in the app" | Yes | shipped |
| C25 | Closing | Keeps every set; on Pro, progress, hold or deload on your plan at your gym | C1, C10 | Yes | shipped |

**If the release is partial** (a slice is held back), the runbook's release step 1 applies the fallbacks below in the release branch, and step 9 checks the result on Production. Each is written into `CLAIM_LEDGER` (`fallback`, RD-D-63), so the change is mechanical. Every `2.0` row is covered: it either has a fallback or names the slices it cannot be separated from.

- **Inseparable (the landing is held with them):** A1 (the page's own Layered tokens and components), A2 and A3 (the `today`, `spotlight` and `workout` captures show their navigation, Today, Spotlight and inline editor), A4 (the `exercise` and `history` captures show A4's History and Exercises), and A6 (the page imports the shared Free and Pro lists and `proFeatures`). Rows C2, C3, C4 and C7 are `inseparable` for this reason. If any of these slices is held, D is held with it and Production keeps the shipped landing; nothing on the page is reworded.
- **C8, without A3b (no `9x`):** the sentence "Add an exercise to today's workout without changing your plan." is removed.
- **C12, without A4's shortcut:** "Turn a reached goal or a finished workout into a progress card and share it where you like." (true since Pitch 28). In practice A4 is inseparable (above), so this fallback applies only if the owner holds the shortcut alone.
- **C13, without C (no `9z`):** "Your training stays private. You choose what to share, and with whom." (architecture §11's wording), and its sub-line is removed.
- **C14, without C:** removed, and the Friends section shows no capture (the `profile` shot shows C's "What friends see" card).
- **C15, without A5:** the Help section, the `help` capture and every section's Help link are removed, because `/help/<id>` does not exist on Production without A5 (it is `/support` there); the header and footer Help links point to `/support`.
- **Without B:** no claim depends on B alone (C11 and the profile fields are Pitch 27 and 27B), but the `profile` capture shows B's profile header, so the Friends section shows no capture.
- **Without A4b:** nothing on the landing changes (no claim names the iPhone plan builder).

The landing ships only as part of the 2.0 web release, so in practice every dependency is met together; the fallbacks exist for a split release.

## 8. Code changes

### 8.1 PR 1 — BLIZZY clean-up

`grep -rli blizzy apps/web/src packages/shared/src apps/mobile/src supabase` on staging `56c8c17e` (re-run for this review) lists seven files, all in `apps/web/src`: `app/admin/billing/page.tsx`, `components/admin/overview.tsx`, `lib/admin/types.ts`, `lib/admin/overview.ts`, `lib/data/admin/billing.ts`, `lib/billing/config.ts` and `lib/billing/screen.ts`. The table adds the files that carry the campaign without the literal (`plan-billing.tsx` renders `promoReminder`; `copy-code.tsx` copies it) and the ones outside those paths (the Prisma schema, migration `9k`, the pipeline guide). Tests under `apps/web/tests` also use the string and are listed in the tests below. Public means a surface anyone but the owner can render.

| File | Line(s) | Kind | Visible to | Change |
|---|---|---|---|---|
| `apps/web/src/components/admin/overview.tsx` | 74–76 | Admin label | Owner | `label="Creator campaign signups"`, `caption="Historical: recorded until the campaign page closed"` |
| `apps/web/src/app/admin/billing/page.tsx` | 10 (comment), heading "Promotions" | Admin label | Owner | Comment: "promotion-code redemptions". Heading: "Promotion code". Add the caption line from design §9. Keep `{o.promo.code} — {BLIZZY.percentOff}% off Pro for {BLIZZY.durationMonths} months` and the redemptions. |
| `apps/web/src/lib/billing/config.ts` | 29–37 (comment) | Comment | Nobody | Replace "It is promoted only on the creator's /blizzy page, never on the generic pricing or upgrade surfaces." with "Its campaign page was retired (OVE-118); the code is entered in Stripe Checkout's promotion-code field, and no public page names it." The constant is unchanged. |
| `apps/web/src/lib/admin/types.ts` | 80 (comment) | Comment | Nobody | "Accounts recorded as signing up from the creator campaign (historical; the page closed in OVE-118)." Field name `fromBlizzy` unchanged. |
| `apps/web/src/lib/admin/overview.ts` | 21, 125 | Data read | Owner (count) | Unchanged: it reads the enum value. |
| `apps/web/src/lib/data/admin/billing.ts` | 5, 254, 277–278 | Data read | Owner | Unchanged: it counts redemptions of the live code. |
| `apps/web/src/lib/billing/screen.ts` | 5, 56–59 (comment), 141 | In-app reminder | Accounts recorded with `signup_campaign = blizzy`, only when Subscribe is offered | Behaviour unchanged (RD-D-31). The comment's "the /blizzy page and its attribution" becomes "the campaign page and its attribution", so no source file holds the path. |
| `apps/web/src/components/billing/plan-billing.tsx` + `components/marketing/copy-code.tsx` | 17, 337–345 (no `blizzy` literal) | In-app reminder | Same | Unchanged. |
| `apps/web/prisma/schema.prisma` | 615–619, 649–653, 811 | Enum, column, doc comments | Nobody | Unchanged (RD-D-4). |
| `apps/web/prisma/migrations/9k_signup_campaign/migration.sql` | all | Migration | Nobody | Unchanged. |
| `docs/pipeline/overload-pipeline-prompt-guide.md` | 405 | Doc | Runs | "25% off Pro for three months (the first three monthly payments, or the first annual payment), applied at checkout, capped at 200 redemptions." (matches `BLIZZY.terms` and the checklist) |

**Kept unchanged, explicitly:** the `SignupCampaign.blizzy` enum value and Postgres type `signup_campaign`; migration `9k`; every `profiles.signup_campaign` value; `PromoRedemption` rows; `BillingAccount.promoCode`; the Stripe coupon and promotion code (test and live); the `BLIZZY` constant's fields; the identifiers `BLIZZY`, `fromBlizzy`, `promoReminder`; the test fixtures that use "BLIZZY" as a code string; **the in-app reminder for campaign accounts** (the one place a lifter can see the code, RD-D-31); and **`/blizzy` stays non-public**: the route was removed in OVE-118, nothing under `apps/web/src` defines or links it, and it answers not-found like any unknown path.

**Already clean (verified by the grep above):** no public page, help article, release note, tour step, shared module, iPhone source or `supabase/` file names BLIZZY. The shipped guards are `tests/unit/blizzy-removed.test.ts` and `marketing-pages.test.tsx` lines 290–303.

**Tests (PR 1):**

- `tests/unit/blizzy-removed.test.ts`, extended:
  - **nothing outside the allowlist names it** (RD-D-34, amended): every file under `apps/web/src`, `packages/shared/src`, `apps/mobile/src` and `supabase/` is read, and a match for `/blizzy/i` fails unless the file is on an allowlist of exact paths, each checked by name: `apps/web/src/components/admin/overview.tsx`, `apps/web/src/app/admin/billing/page.tsx`, `apps/web/src/lib/admin/types.ts`, `apps/web/src/lib/admin/overview.ts`, `apps/web/src/lib/data/admin/billing.ts`, `apps/web/src/lib/billing/config.ts`, `apps/web/src/lib/billing/screen.ts` and `apps/web/src/components/billing/plan-billing.tsx`. The test also fails if an allowlisted path no longer exists, so the list cannot go stale silently. Directory prefixes are never allowlisted;
  - **the kept things are still there:** `schema.prisma` declares `enum SignupCampaign { blizzy … }`; migration `9k` exists and creates `'blizzy'`; `BLIZZY.code === "BLIZZY"`, `percentOff === 25`, `durationMonths === 3`, `maxRedemptions === 200`;
  - **`/blizzy` stays non-public:** no `page.tsx`, `route.ts` or redirect under `apps/web/src/app` or in `next.config.ts` serves it, and no file under `apps/web/src` contains the path string `/blizzy` (the admin label included).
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
- `PLANS_SUMMARY` (in `lib/marketing/copy.ts`) is **removed** in PR 2 (RD-D-64). Its only reader is the shipped landing's plan cards, which the full lists replace; nothing else (pricing metadata included) reads it. `marketing-pages.test.tsx`'s no-Pro-words check over `[...PRO_FEATURES, PLANS_SUMMARY.pro]` reads `PRO_FEATURES` alone.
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
  /** A section's Help link (RD-D-66). The Help section's "Browse Help & guides" button is separate and goes to /help. */
  help: { label: string; article: LandingHelpArticleId } | null;
  /** Ledger rows this section's words carry (lib/marketing/claims.ts). */
  claims: readonly string[];
};

/** The six shipped web articles the landing links (RD-D-66). A typo is a type error. */
export type LandingHelpArticleId =
  | "progress-spotlight" | "how-calls-work" | "edit-a-finished-workout"
  | "gym-specific-weights" | "what-friends-can-see" | "iphone-and-web";

export const HERO = { label, title, body, caption } as const;
export const LANDING_SECTIONS: Record<LandingSectionId, LandingSection>;
export const PRIVACY_LINE = {
  title: "Your training stays private. You choose what friends see.",
  body: "Friends see your username, display name and bio, and only what you turn on: the names of lifts with a new best set, your workout count, or your block's week. Each starts at Only me.",
} as const;
export const GYM_LINE = "Machine weight is kept per gym";
/** The Pro card's line while billing is off, on the landing only (RD-D-51): the landing shows no prices. */
export const LANDING_NOT_ON_SALE = "Pro subscriptions aren't on sale yet.";
export const CHANGELOG_EMPTY = {
  title: "No public release notes yet.",
  body: "Signed in, you'll find every update to Overload in the app under What's New.",
} as const;
```

The exact strings are design §5. `lib/marketing/claims.ts` (new, pure) mirrors §7:

```ts
export type ClaimFallback =
  | { kind: "reword"; text: string }          // C12, C13
  | { kind: "remove" }                        // C8, C14, C15
  | { kind: "inseparable"; slices: readonly ("A1" | "A2" | "A3" | "A4" | "A6")[] }; // C2, C3, C4, C7

export const CLAIM_LEDGER: readonly {
  id: `C${number}`;
  dependency: "shipped" | "2.0" | "2.0 + 9x" | "2.0 + 9z";
  /** Required for every row that is not "shipped" (RD-D-63). */
  fallback: ClaimFallback | null;
}[];
```

The `pricing` page keeps the shipped `PRICING.notOnSale` ("… These are the prices when they are."), which is true there because `/pricing` shows the prices. The landing's Pro card passes `LANDING_NOT_ON_SALE` to the shipped `ProAvailability` (its `notOnSale` prop already takes the words), so no component changes.

`BANNED_PHRASES` is **unchanged**: nothing is added to it (RD-D-65). It holds marketing clichés, and the claims below need context a phrase list cannot carry ("App Store" is allowed in a negated sentence). Instead `tests/unit/marketing-pages.test.tsx` asserts, on the rendered landing text (RD-D-13, RD-D-19, RD-D-65):

- every sentence that contains "App Store" also contains "isn't";
- it contains "TestFlight" and "private beta";
- it matches none of these case-insensitive, word-bounded patterns: `/\bdownload\b/`, `/\binstall\b/`, `/\bget the iphone\b/`, `/\bavailable on\b/`, `/\bandroid\b/`, `/\bgoogle play\b/`, `/\bkg\b/`, `/\bkilograms?\b/`, `/\bunits?\b/`, `/\bphotos?\b/`, `/\bpublic profiles?\b/`. Word boundaries keep "community" or "opportunity" from matching `unit` and keep "kg" from matching inside a longer token;
- no "plan import" (already banned) and no price string (`$`) on `/` (RD-D-15);
- with billing off, the Pro card shows "Pro subscriptions aren't on sale yet." and the page contains no "prices" (RD-D-51).

### 8.4 The landing page (PR 2)

`app/(marketing)/welcome/page.tsx` renders design §5 in this order: hero, `today`, `call`, `log`, `gyms`, `friends`, `help`, `boundary`, `plans`, `platforms`, `get-started`.

- **Server component**, as today. `ModeCta` (hero, closing) and `ProAvailability` (Pro card) stream behind skeletons, unchanged.
- **Media:** `ScreenshotFrame` (§9.5) for `today` (pair), `spotlight`, `exercise`, `workout` + `history` (pair at 1024+), `profile`, `help`. A shot whose sources are `null` renders the shipped labelled pending frame (PR 2 ships with every new shot pending; PR 3 fills them).
- **Help links:** a small server component `HelpLink({ article: LandingHelpArticleId, label })` that confirms the article through `helpArticle(id, "web")` from `@overload/shared/help/catalog` and renders `/help/<id>`. The id is typed (RD-D-66), so a misspelled id fails the typecheck; an id the catalogue drops later throws at render, and the unit test catches it first. The label shown is the design's short label, not necessarily the article title.
- **Styling:** Layered utilities only (`bg-canvas`, `bg-surface`, `text-text-secondary`, `bg-primary` …), Layered `Card` from `components/layered/card`, `Button`, `SectionLabel`. No literal color, no `bg-muted/40` bands, no hover translate, no radial blue wash, no grid backdrop (the hero uses the `canvasWash` token).
- **Motion:** `Reveal` (moved from `components/landing/reveal.tsx` to `components/marketing/reveal.tsx`) with its `motion-reduce:` path; nothing else animates.
- **Metadata:** unchanged title and description; the social image is the file convention (§9.6).
- **Removed:** `components/landing/{immersive-band,landing-image,product-bits,trend-reveal-chart}.tsx`, `lib/landing/{images,image-manifest}.ts` and their tests; `recharts` stays a dependency (charts in the app use it).

### 8.5 Public header (PR 2)

`components/marketing/marketing-frame.tsx`:

- md+ unchanged in content: lockup, Pricing, Help, Changelog (Changelog hidden at 768–1023), `ModeCta placement="header"`.
- Below md: lockup and `ModeCta placement="header-compact"` (new placement in `mode-cta.tsx`). `SiteMobileNav` and its sheet are removed (RD-D-9). Its labels are fixed so the header fits at 390 px (RD-D-67):

  | Mode | Text button | Small primary button |
  |---|---|---|
  | public | "Sign in" | "Create account" (`resolveCta`'s "Create an account", shortened for this placement only) |
  | invite (legacy) | "Sign in" | "Join" (for "Join with an invite code") |
  | closed | none | "Sign in" |
  | signed in | none | "Open Overload" |

  The short labels live beside the placement in `mode-cta.tsx` as a map from `resolveCta`'s label; the hrefs are `resolveCta`'s. The accessible name equals the visible label.
- `resolveCta` and its rules are unchanged; `tests/unit/marketing-routing-cta.test.ts` gains the `header-compact` placement cases.

### 8.6 Changelog (PR 2)

The empty-state card uses `CHANGELOG_EMPTY`. The list path is unchanged. `tests/unit/public-changelog.test.tsx` asserts the new words and that "almost here" and "launch" no longer appear.

### 8.7 Pricing (PR 2)

No code change beyond the shared Free list. The page is restyled only where it used non-Layered classes (`border-primary/40` → `ring-accent-edge`, `bg-card` → `bg-surface`), with no layout change.

### 8.8 The `iphone-and-web` Help sentence (PR 2)

The article's third paragraph, "Plans and billing are managed on the Overload website.", has the same ambiguity as C24 had: "Plans" is also the word for training plans, which the iPhone builds since A4b. PR 2 changes that paragraph only (RD-D-50), with `overload-help-content`:

- new words: "Your Free or Pro plan and billing are managed on the Overload website.";
- `lastReviewed` becomes the PR's date; the id, title, questions, synonyms and links are unchanged;
- the article is shared, so the web shows it on deploy and the iPhone after a staging OTA. PR 2 publishes one staging OTA if the staging-only Expo token is configured (CLAUDE.md review loop); otherwise the next staging OTA carries it, and PR 2's description says so. Installed TestFlight builds keep the old sentence, which is ambiguous but not false;
- tests: the help catalogue suites stay green, and `tests/unit/help-catalog.test.ts` asserts the article contains "Free or Pro plan" and no paragraph starts "Plans and billing".

### 8.9 Usernames that signup reserves are also refused on a change (PR 1)

The demo handles (§9.1) must be names no Production account can hold. Signup already refuses every name `isReservedUsername` reserves (anything starting with `admin` or `overload`, ignoring case and separators). A username **change** through `updateProfile` (`lib/accounts/profile.ts`, the path both Settings on the web and `PUT /api/mobile/v1/me/profile` use) refuses only the route names `find` and `blocked` (`isRouteReservedUsername`, RD-B-93), so today a Production account could rename itself `overload_demo_sam`. PR 1 closes that (RD-D-52):

- `updateProfile` refuses a **change** to a name for which `isReservedUsername` is true, with the shipped neutral words (`USERNAME_NOT_AVAILABLE`, "That username isn't available.") and the shipped `validation_error` shape. It replaces the `isRouteReservedUsername` call, because `isReservedUsername` already includes the route names.
- An account that already holds such a name keeps it and can still save everything else (the RD-B-93 rule: only a change is checked).
- Development tooling is unaffected: `npm run dev:test-account` validates with `checkUsername` (shape and the exact reserved words only) and writes the profile directly on `overload-dev`, so `--username overload_demo_sam` works there (checked for this review: `checkUsername("overload_demo_sam")` and `checkUsername("overload_demo_jordan")` are `ok`, `isReservedUsername` is `true` for both, `isRouteReservedUsername` is `false` for both).
- Tests: `tests/integration/isolation/profile.int.test.ts`, beside its RD-B-93 case ("a change to a page's name (find, blocked) is refused…"), gains: a change to `overload_x`, `overload__team` and `admin2` is refused with the neutral words and writes nothing; a profile that already holds `overload_demo_sam` saves a new first name; a change to an unreserved name still works. `mobile-account-settings.int.test.ts` gains the same refusal through `PUT /me/profile` (`validation_error`, the `username` detail). This is an integration test, so PR 1's gate adds `npm run test:integration` (§15).
- This is a tightening of a signup defense to the rename path, not a loosening. No migration, no client change (both clients already show the `username` field error).

## 9. Screenshots and the social image (PR 3)

### 9.1 The demo accounts

**Handles no real account can hold (RD-D-52, RD-D-53).** Both usernames start with `overload`, which public signup refuses (`isReservedUsername`) and which, after PR 1 (§8.9), a username change refuses too. So no Production account can create either name or rename itself to it. The display names are fictional and free text, which is not identity: any account can type any display name, and no screen treats it as one.

| Account | Email (overload-dev only) | Username | First and last name | Display name | Bio |
|---|---|---|---|---|---|
| Demo | `o2-d-demo@example.com` | `overload_demo_sam` | Sam Rivera | Sam Rivera | "Upper/lower, four days a week." |
| Friend | `o2-d-demo-friend@example.com` | `overload_demo_jordan` | Jordan Lee | Jordan Lee | none |

**How they are made** (on `overload-dev` only, by the development tool, never against Production; the tool refuses any project but `overload-dev`):

```bash
set -a; . apps/web/.env.overload-dev; set +a   # the dev tool's environment: sourced, never printed
npm run dev:test-account -- --email o2-d-demo@example.com --username overload_demo_sam \
  --profile standard --confirm-ref vdxrmfadikwzodjljbdi --execute
npm run dev:test-account -- --email o2-d-demo-friend@example.com --username overload_demo_jordan \
  --profile standard --confirm-ref vdxrmfadikwzodjljbdi --execute
```

- `standard`: Upper A today, Barbell Bench Press ready to go up, Pro by comp, so calls, trend and Spotlight show.
- **The setup path works as written:** `dev-test-account` validates `--username` with `checkUsername` (shape plus the exact reserved words `admin`, `overload` and the like), which accepts both handles; `isReservedUsername`'s prefix rule is only in signup and (after PR 1) the rename path, neither of which the tool uses. Checked for this review by calling both functions; PR 3 proves it end to end by creating the accounts.
- **The provisioned name is "Staging Tester"** (`provision.ts` writes `firstName: "Staging"`, `lastName: "Tester"`), so the greeting would read "Good morning, Staging." The capture script's `--setup` step therefore runs first, signed in as each account **through the app's own UI on the staging preview** (never SQL), and saves, in Settings → Profile, the first and last name above (the username field is left as it is, so §8.9 does not apply); in Edit profile, the display name and bio. Both profiles are private by default (27C), and a request can't reach a hidden account (`eligibleToSend` in `lib/data/social-access.ts` needs the recipient discoverable or already related). So the run turns on Jordan's "People can find me by username" in Profile & privacy. Sam then sends a friend request to `overload_demo_jordan`, Jordan accepts it, and Jordan's setting is turned off again. Shown to friends stays at Only me for both. These are the accounts' own writes on `overload-dev` (RD-D-54).
- **Taken handles:** if an earlier capture left a handle taken on `overload-dev` by another account, the tool refuses ("belongs to a different account; nothing was changed") and the run uses the next free suffix (`overload_demo_sam2`, `overload_demo_jordan` → `overload_demo_jord2`), still inside the reserved prefix and at most 20 characters. Alt text never names a username.
- No other account appears. Settings, email, account details and admin are never captured.

### 9.2 The web capture script

`apps/web/scripts/marketing-shots/` (new, operator tooling, not shipped):

- `cli.ts`: `npx tsx scripts/marketing-shots/cli.ts --base-url <preview URL> --account o2-d-demo@example.com [--friend o2-d-demo-friend@example.com] [--setup] [--execute]`.
- **Host guard (`guard.ts`, unit-tested; RD-D-56).** An allowlist, not a denylist. The base URL must be `https://`, and its host must be one of:
  - the staging branch alias, `overload-training-git-staging-<scope>.vercel.app`;
  - a branch preview alias, `overload-training-git-<branch>-<scope>.vercel.app`, where `<branch>` is not `main`. (`-git-main-` is the Production branch's alias and is refused by name.)

  Any other host is refused, including `overloadtraining.app`, `www.overloadtraining.app`, `localhost`, deployment-hash URLs, and the project's Production `vercel.app` aliases. Those aliases are not written anywhere in the code (`lib/accounts/auth-redirect.ts` allows "any `*.vercel.app` (preview + the Vercel prod alias)" without naming it), so PR 3 lists the Production deployment's aliases once with a read-only `vercel inspect` and pins each one in the test. At minimum these are `overload-training.vercel.app`, `overload-training-<scope>.vercel.app` and `overload-training-git-main-<scope>.vercel.app`.

  A host that passes the allowlist is then confirmed: the script runs `vercel inspect <url>` from a linked scratch directory and continues only if the deployment's target is not `production` and its state is `READY`. Any error refuses the run: a failed command, a timeout, output it cannot parse, or a missing target. Unit tests feed the parser a Production result, a preview result and malformed output.
- **Account guard:** refuses an account email outside the reserved test domains, and refuses without `--execute` (a dry run prints the plan of captures). It never reads `.env*`.
- **Credentials:** the password is read from `~/.overload-dev/accounts/<email>.txt`, held in memory, typed into the login form, and never logged or written elsewhere.
- **Protected preview:** the Vercel `x-vercel-trusted-oidc-idp-token` header, scoped to the preview host, from `vercel env run` in a linked scratch directory (the A6 baseline recipe). The Vercel toolbar is blocked with `page.route`.
- **Captures:** Playwright Chrome, `deviceScaleFactor: 2`, `reducedMotion: "reduce"`, light then dark (`colorScheme`, with the account's appearance left on System). Phone 390 × 844; desktop 1440 × 900. Each capture waits for `document.fonts.ready` and the route's heading, then takes a viewport (not full-page) screenshot, so sticky bars sit where a person sees them.
- **Forbidden-text check (RD-D-54):** before the first capture, Today's greeting must contain "Sam", or the run stops. Before every capture, `assertCapturable(page)` reads `document.body.innerText`, every `alt`, `aria-label` and `title` attribute, and the document title. It refuses the capture if any of them contains "Staging", "Tester", "@example.com", either demo email, or `~/.overload-dev`. The function is pure over the collected strings and unit-tested, and the same check runs over every `alt` and caption in the manifest.
- **States:**

  | Shot | Route and action |
  |---|---|
  | `today` | `/` |
  | `spotlight` | `/`, scroll the Spotlight's section label to 40% of the viewport |
  | `exercise` | `/history/exercises/<Barbell Bench Press id>` |
  | `workout` | Start today's workout (a write by the demo account), log set 1 as 185 × 8, focus set 2 |
  | `history` | `/history` (Workouts) with the most recent finished workout selected |
  | `profile` | `/you` |
  | `help` | `/you/help`, the signed-in Help & guides inside the app (RD-D-57), not the public `/help` |

- **Output (RD-D-55):** PNG to a scratch folder, then `sharp` writes WebP at quality 90 into `public/marketing/screens/o2/`. `sharp` is already a direct dependency of `apps/web`, so nothing new is added. The script never calls `withMetadata`, `keepMetadata`, `keepExif`, `keepXmp` or `keepIccProfile`; `sharp` drops metadata by default, and a unit test reads the script's source for those names. The script prints each file's size and dimensions.

### 9.3 Files, sizes and formats

- **Location:** `apps/web/public/marketing/screens/o2/<shot>-<scheme>-<form>.webp`, where `form` is `phone` or `desktop`.
- **Count: 18 WebP files.** Each of the following comes in light and dark: `today` phone and desktop (4 files), `spotlight` phone (2), `exercise` phone and desktop (4), `workout` phone (2), `history` desktop (2), `profile` phone (2) and `help` phone (2). The OG image is separate (§9.6).
- **Sizes:** phone 780 × 1688 (390 × 844 at 2×); desktop 2880 × 1800 (1440 × 900 at 2×). An owner-supplied iPhone capture is resized to 780 wide with `sharp`, keeping its aspect ratio.
- **Budget:** at most 400 KB per file, which a test checks by reading the bytes. The 18 files total under 5 MB.
- **Format:** WebP, sniffed by magic bytes in the test (like `sniffImageType`), with no `EXIF` or `XMP ` chunk (§9.7).
- **Old files:** `public/marketing/screens/*.png` (the 2026-11-04 set) are deleted in PR 3.

### 9.4 Phone frames and optional iPhone captures

- **Default (RD-D-59):** every phone frame is the **web phone capture** (390 × 844 at 2× on the staging preview), with `client: "web"` in its provenance. Its caption and alt text describe the screen and never say "iPhone" (RD-D-24). The web phone layout shows the same five tabs and Layered screens as the app (A2), so the page shows nothing the product does not do.
- **The run never starts, stops or uses Metro, a simulator or a device**, and builds nothing (owner rules; `overload-visual-review`).
- **Optional owner step (runbook §2 item 5):** the owner may replace any phone shot with a real iPhone capture from the staging development build, signed in as the demo account, in light and dark. A run then resizes the files, strips their metadata (§9.7), sets `client: "ios"` and a device name in the manifest, and may caption them "iPhone". Nothing else changes.

### 9.5 The manifest and the frame

`lib/marketing/screenshots.ts`:

```ts
export type ShotId = "today" | "spotlight" | "exercise" | "workout" | "history" | "profile" | "help";

export type ShotProvenance = {
  synthetic: true;
  client: "web" | "ios";
  /** "web 390 × 844 @2x", "web 1440 × 900 @2x", or the owner's device for an iPhone capture */
  device: string;
  /** The Vercel preview deployment id, or the EAS build id + OTA group for an owner iPhone capture. */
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

- `ScreenshotFrame` takes `shot` and `form` and keeps the one-`<picture>`, one-download approach: `<source media="(prefers-color-scheme: dark)">` for dark, and the light `<img>` with explicit width and height. Phone frames get the radius-36 rim; desktop frames get the radius-20 card (design §4).
- `ScreenshotPair` (new, marketing-only) composes a desktop and a phone frame per design §10.
- Captions never say "iPhone" unless `client === "ios"` (RD-D-24). The hero's caption is "Example data from a demo account." in every case.

### 9.6 The social image

- **Approach:** keep the shipped static file convention (`src/app/opengraph-image.png`), replaced (RD-D-20). Add `src/app/opengraph-image.alt.txt` with design §8's alt text. Next.js emits `og:image`, its size and `og:image:alt`. There is no `twitter-image` file, because Twitter/X falls back to `og:image`.
- **Size:** a 1200 × 630 PNG under 300 KB, with no ancillary text or metadata chunk (§9.7).
- **Composition (RD-D-58):** `apps/web/scripts/marketing-shots/og.ts` renders `og-template.html` (in the same folder) with Playwright at 1200 × 630, DPR 1:
  - **background:** the Layered dark `canvas` with its `canvasWash`, both read from `packages/shared/src/design/tokens.ts`;
  - **lockup:** composed exactly like `OverloadLockup` (`components/brand/overload-lockup.tsx`): the mark `public/brand/overload-mark.png` and the word "Overload" set in the `text` token. The word is not typed into the template. `og.ts` takes an element screenshot of the shipped `OverloadLockup` from the same preview's dark `/welcome` header. `omitBackground: true` removes only the page's default background, so before the capture it also injects a style that sets the canvas, the body, the header and its glass fill (`background`, `background-color`, `backdrop-filter` and the bottom hairline) to transparent or none. A test of the template's style string checks this. The capture is scaled so the mark is 56 px tall. The word is therefore the deployment's own Geist at the shipped weight and tracking. The black `public/brand/overload-logo.png` and the glow icon are not used;
  - **media:** the committed dark desktop `today` capture, cropped in a radius-20 frame.

  The image is reproducible from the committed captures and the preview.
- **Metadata:** `app/layout.tsx` is unchanged. `publicPageMetadata` names the image in its `openGraph` (`SOCIAL_IMAGE`: `/opengraph-image.png` on the canonical origin, 1200 × 630, with the alt text), because a page's own `openGraph` replaces the root's file-convention image (RD-D-112, amending the earlier "`publicPageMetadata` unchanged"). `CRAWLABLE_ASSET_PREFIXES` already allows `/opengraph-image` and `/marketing/`.
- **Verification (RD-D-68):** PR 3 checks the file itself (size, format, chunks, and that it is visually compared beside the preview). A link-preview unfurl cannot reach a protected preview, so the unfurl check is **unverified until Production** (runbook §4 step 9), and the closeout reports it as such.

### 9.7 Image metadata (PR 3)

- **No new image carries metadata (RD-D-55).** `tests/unit/image-metadata.test.ts` (new) walks every `.png` and `.webp` under `apps/web/public` and `apps/web/src/app`:
  - for a PNG, it refuses the chunk types `eXIf`, `tEXt`, `iTXt`, `zTXt` and `caBX` (C2PA);
  - for a WebP, it refuses the RIFF chunks `EXIF` and `XMP `.

  This covers the 18 screens, the OG image, and every shipped web image.
- **The shipped web PNGs are cleaned in PR 3.** Eight files carry a `caBX` (C2PA) chunk today: `public/brand/overload-icon-glow.png`, `overload-icon.png`, `overload-logo.png`, `overload-symbol.png` and `overload-wordmark-hero.png`, and `src/app/icon.png`, `apple-icon.png` and `opengraph-image.png`. The OG image is replaced anyway. For the other seven, PR 3 removes the `caBX` chunk only. It copies every other chunk byte for byte, so `IHDR`, `PLTE` and every `IDAT` are unchanged and the pixels are identical. PR 3 proves this by comparing the concatenated `IDAT` bytes before and after, and states it in the PR. If any file would change beyond that chunk, it is left as is and listed in the owner notes instead.
- **Not in D:** `apps/mobile/assets/icon.png` (`eXIf`, and XMP in `iTXt`) and `apps/mobile/assets/splash-icon.png` (`eXIf`). They are native build inputs that change the runtime fingerprint, and a run cannot verify a native build. OQ-D-7 covers them.

## 10. Authorization and privacy

- The landing reads no account data; `getMarketingContext` reads only whether an auth session exists, the signup mode and the billing state (unchanged).
- Admin pages keep `requireAdmin()`; PR 1 changes labels only, and the admin privacy boundary (no training content) is unchanged.
- Images: only the two demo accounts, with fictional names and reserved handles (§9.1), no email, no Settings screen, no metadata (§9.7), and no "Staging" or "Tester" text (the forbidden-text check, §9.2). The manifest stores no email or id: the type forbids it, and a test checks every provenance object's keys.
- Before the release, the owner confirms with read-only SQL that no Production profile holds either demo handle (runbook §3 G12, RD-D-53).
- The capture script accepts only the staging and branch-preview hosts, confirmed non-Production by `vercel inspect` (§9.2). It refuses non-test emails, writes nothing outside `public/marketing/screens/o2/`, `src/app/opengraph-image.png` and a scratch folder, and its only data writes are the demo accounts' own actions through the app's UI on `overload-dev`.
- PR 1's rename refusal (§8.9) touches only the acting account's own profile through the shipped scoped `updateProfile`; the isolation suite's profile cases cover it.
- No analytics, third-party script or tracking is added.

## 11. Testing

### 11.1 Unit (web jest)

- `marketing-pages.test.tsx` (rewritten landing parts):
  - one `h1`; section ids in design §5.12 order; the hero caption;
  - every `LANDING_SECTIONS[*].help.article` resolves with `helpArticle(id, "web")` (and appears in `articlesFor("web")`);
  - every `LANDING_SECTIONS[*].help.article` is a `LandingHelpArticleId` (typed) and the six ids are exactly the union's members;
  - the Free card lists exactly `FREE_FEATURES`; the Pro card lists "Everything in Free" then `proFeatures({ client: "web", planImport: false })`;
  - closed mode offers no signup link; signed in offers "Open Overload"; free-Pro period shows "Included for everyone right now"; billing off shows "Not on sale yet" and `LANDING_NOT_ON_SALE`, never "These are the prices"; billing on shows neither and no price;
  - C9's sentence reads "nothing changes until you save, and nothing is deleted" and the page contains no "overwritten"; C24's reads "Your Free or Pro plan and billing";
  - the platforms and truth assertions in §8.3;
  - no BLIZZY (kept);
  - banned phrases, no exclamation marks, no invented numbers or social proof (kept, run over the new copy).
- `marketing-claims.test.ts` (new): every claim id in `LANDING_SECTIONS[*].claims` exists in `CLAIM_LEDGER` and every ledger row is used; every non-`shipped` row has a non-null `fallback` (RD-D-63); every `reword` text passes the banned-phrase check and the truth patterns; every `inseparable` row names only A1, A2, A3, A4 or A6.
- `marketing-screenshots.test.ts` (replaces the manifest block): exactly 18 source files; every one exists, is WebP by magic bytes, is at most 400 KB, and matches its declared width and height; every provenance is `synthetic: true`, `account: "demo"`, and has only the declared keys; `client === "web"` shots' alt and caption do not contain "iPhone"; no alt or caption contains "Staging", "Tester" or "@"; the old PNG directory is gone (PR 3).
- `image-metadata.test.ts` (new, PR 3): §9.7.
- `marketing-routing-cta.test.ts`: the `header-compact` placement.
- `marketing-shots-guard.test.ts` (new, PR 3): the host allowlist accepts the staging alias and a branch alias, and refuses `overloadtraining.app`, `www.overloadtraining.app`, every Production `vercel.app` alias PR 3 listed (at least `overload-training.vercel.app`, `overload-training-<scope>.vercel.app`, `overload-training-git-main-<scope>.vercel.app`), `localhost`, `http://` and a deployment-hash URL; the `vercel inspect` parser refuses a Production target, a non-READY state, malformed output and a command error; the account guard refuses a non-test email and a missing `--execute`; `assertCapturable` refuses "Staging", "Tester" and an email; the script source never names `withMetadata`, `keepMetadata`, `keepExif`, `keepXmp` or `keepIccProfile`.
- `og-image.test.ts` (new, PR 3): `opengraph-image.png` is a PNG of exactly 1200 × 630 under 300 KB; `opengraph-image.alt.txt` exists and contains "demo account"; `og-template.html` references `overload-mark.png` and not `overload-logo.png` or `overload-icon-glow.png`.
- PR 2: the `iphone-and-web` sentence (§8.8); `marketing-routing-cta.test.ts` covers the four `header-compact` rows (§8.5).
- PR 1 tests (§8.1, §8.9).

### 11.2 Integration

PR 1 adds the integration cases for the username-change refusal (§8.9). One goes in `tests/integration/isolation/profile.int.test.ts`, beside the RD-B-93 case. The other goes in `tests/integration/mobile-account-settings.int.test.ts`, through `PUT /me/profile`. No other server code changes, so there is no other new integration test. The full suite runs in PR 4 (§12).

### 11.3 Visual

`e2e/visual/public-pages.spec.ts` (new, beside the shipped `design-system.spec.ts`, `help-public.spec.ts` and `keyboard.spec.ts`), on the eight width × scheme projects of `playwright.visual.config.ts`:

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
| R4 | Unit, every workspace, and the workspace check | root `npm test` (each workspace's `test`, then `posttest`: `verify:workspaces`) | web and shared: guards, tokens, icons, help, tours, entitlements, social privacy, marketing; iPhone: native screens, words, purchase-word guard, fingerprint inputs; workspace boundaries |
| R5 | Unit (iPhone), only if R4's mobile run times out | `npm test -w @overload/mobile` alone (a `renderRouter` suite can time out beside the web run) | as R4, mobile part |
| R6 | Integration and isolation | `npm run test:integration` (embedded Postgres, about 8 minutes) | isolation suite, mobile API registry, logging integrity, A3b, A4b, B, C |
| R7 | Build | `npm run build` | the web production build and `check-client-bundle.mjs` |
| R8 | Visual | `public-pages.spec.ts`, `design-system.spec.ts` (the gallery), `help-public.spec.ts` and `keyboard.spec.ts` against the staging Vercel preview, without `--update-snapshots` | Layered screens and public pages at 8 projects |
| R9 | e2e | `npm run test:e2e` (local production build, unroutable database) | auth redirects, public routing |

Each result is recorded in the Closeout (below) and in PR 4's description with the commit, the date and the counts. A failure is fixed in PR 4 (or a follow-up PR) before the Closeout says passed; a check that was not run is reported as not run.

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
| D Landing | §11 unit tests; public-pages baselines; `image-metadata`; the profile rename refusal (`profile.int`) | The landing on a real phone browser and desktop, light and dark (runbook §2). The OG file on the staging preview (runbook §2 item 6). The OG image **in a link-preview unfurl is unverified until Production** (runbook §4 step 9): no unfurl tool can reach a protected preview (RD-D-68) |
| Mobile API compatibility | The mobile API registry and contract tests (`mobile-*.int`) for the current app | Each endpoint changed in A3b, A4b, B and C checked against builds 1.0.0 (2) to (5) (§14, runbook G11); a code comparison, not a device run |

### 12.3 The Closeout: the final report (brief §13)

There is no `acceptance.md` (RD-D-40, amended). CLAUDE.md allows no run report, and the runbook holds only the owner's steps. As B and C did, PR 4 writes the report into this spec's **Closeout** section (at the end of the Owner notes) and copies it into PR 4's description. It answers the brief's thirteen items in order. Each item links to the PRs, specs and evidence, and reports nothing it did not check:

1. Updated design skills and `CLAUDE.md` guidance (Phase 0, C's amendment).
2. The Layered tokens and component inventory (A1; the gallery baselines).
3. Navigation and screen redesigns (A2, A3, A4), with the references compared.
4. Workout improvements and planned-workout Add exercise (A3, A3b).
5. Profile, Friends and granular privacy status (B, C; security reviews 1 and 2).
6. Help Center and onboarding coverage (A5: articles, tours, contextual entry points, the invitation).
7. Free/Pro verification results (A6; the entitlement-state tests; the landing lists).
8. Landing-page updates (D: sections, ledger, screenshots, OG image).
9. Migration requirements: `9x` (A3b, on `overload-dev`), `9y` (A4c, **not built**), `9z` (C, on `overload-dev`), and the order caveat.
10. Staging web deployment and iPhone build and OTA details (the staging deploy, dev build 0.1.0 (4), the latest staging OTA group per slice).
11. Test results (§12.1 table), independent reviews, accessibility checks.
12. Remaining device-only acceptance steps (§12.2's right column, merged with each slice's runbook).
13. Unresolved risks and follow-ups: the open owner decisions from every slice, A4c, the timing channels, the `account.db` relation-traversal follow-up, the 27B-era Production privacy text, #460 and build 1.0.0 (5), and the mobile asset metadata (OQ-D-7).

It ends with "Production promotion is not authorized; see runbook §3."

### 12.4 Status updates

PR 4 sets the README's D row to done on staging and updates the milestone description. It also rewords the A5 Help & guides note's body on staging and updates `help-invitation.test.ts` to match (RD-D-61). Every other note is left as it is. It also reconciles every slice spec whose **Status** line no longer matches the README's status table (RD-D-69). The A4 spec still reads "In review (docs only; nothing is built)" while the README records A4 as done on `staging` (#486 to #493). PR 4 changes only those status lines, citing the README row, and no other text in an earlier slice's documents.

## 13. The coordinated release (documented, not started)

The full steps and gates are in [runbook.md](runbook.md) §3 and §4. The release is in two parts, as the Pitch 28 and Workout Corrections releases were (#449 then #450; #458 then #460).

**Release A: web, API and migrations.**

1. The owner approves Production.
2. A4c is built, or its requirement is waived (RD-D-42).
3. Every slice's device checks pass, and the mobile API compatibility check passes (RD-D-62).
4. No Production profile holds a demo handle (RD-D-53).
5. A release branch from `main` carries the approved 2.0 commits, with `entries.ts` reconciled against #460 (RD-D-60).
6. The held 2.0 notes are removed from that branch. Only the invitation's cutover note stays (RD-D-61).
7. The app-config minimum version is raised to 1.0.0 (3).
8. A backup is taken, then `9x`, `9y` (if A4c ships) and `9z` apply in name order.
9. The web release deploys.
10. The privacy policy goes live, and the App Store privacy answers are reviewed.

**Then the iPhone build.** A new TestFlight build carries the 2.0 iPhone UI (RD-D-43). Production OTAs then target only that build's runtime.

**Release B: the held notes.** The held 2.0 notes are re-dated to the day that build is available to testers in "iOS Overload Beta", and merged only then. Finally `main` syncs back into `staging`.

## 14. Backward compatibility, OTA and build impact

- **D itself:** no API contract, schema or native change. PR 1's rename refusal returns the shipped `validation_error` with the shipped `username` detail through `PUT /me/profile`, which every installed build already shows as a field error (the RD-B-93 precedent), so installed builds are unaffected. PR 2's Help sentence reaches the staging app by a staging OTA (§8.8); installed TestFlight builds keep the old, ambiguous but not false, sentence. No development build.
- **The 2.0 release (gate G11, RD-D-62):** CLAUDE.md requires a backward-compatibility check against the app versions in the wild for any release that includes the mobile API. 2.0 includes A3b, A4b, B and C, which change or add mobile API endpoints. Before the release PR opens, a run lists every endpoint those slices added or changed (from their specs' API sections and the `/api/mobile/v1` registry diff between `main` and the release branch). It then checks each one against the commits that builds 1.0.0 (2), (3), (4) and (5) were built from. The check covers four things:
  - every field an older build decodes is still present, with the same type and meaning;
  - no enum value an older build switches on has been added without a default branch;
  - no request an older build sends is now refused;
  - every new endpoint is unused by old builds.

  A break is fixed (additively) or covered by raising the app-config minimum version, which the release already raises to 1.0.0 (3). Build (2) is then told to update rather than break. The result goes in the release PR. It is a code comparison, not a device run, and is reported as such.
- The landing's iPhone wording is true for builds 1.0.0 (3) and (4) today, for (5) once the owner's App Store Connect steps make it available (#460), and for a future 2.0 TestFlight build alike.

## 15. Slicing and gates (reviewable PRs into `staging`)

| PR | Scope | Tests | Review | Gate to merge |
|---|---|---|---|---|
| 1 | BLIZZY clean-up (§8.1), the pipeline-guide correction, the username-change refusal (§8.9) | §8.1, §8.9 | Independent reviewer agent: privacy of admin labels, nothing kept was touched, the rename refusal is scoped and neutral | lint, typecheck, format, unit, build, `npm run test:integration` (the profile cases) |
| 2 | Landing, header, Free list, changelog, retirements, claims, the `iphone-and-web` sentence and its staging OTA (§8.2–§8.8) | §11.1, pricing and changelog baselines | Independent review + `overload-visual-review` against the preview at 8 projects | lint, typecheck, format, unit, build, the visual run on the PR's preview |
| 3 | Demo accounts, capture script, screenshots, OG image, web PNG metadata clean-up, landing baselines (§9) | §11.1 (PR 3 items), §11.3 | Independent review of every image for personal data, metadata and truth | as PR 2 |
| 4 | Regression run, the Closeout, README, stale slice status lines, milestone (§12) | §12.1 full run | Independent review of the Closeout against the evidence | the full suite green |

PR 2 may merge before PR 3: the landing then shows labelled pending frames on staging until PR 3, never a mock-up.

## 16. Visual acceptance references

- The landing, the header, the changelog empty state, the OG image and the admin labels: [preview.tsx](preview.tsx) (no approved board exists; RD-D-6).
- Each capture must match the board of the screen it shows (design §7): `p3w-dToday-*`, `r3c-today-*`, `p3t-today-*`, `p3t-todayScroll-*`, `p3x-spotlight-*`, `p3p-historyEx-*`, `r3c-workout-*`, `p3w-dHistory-*`, `p3s-me-*`, `p3h-help-*`.
- The Free and Pro list words: `p3e-dBilling-*`.
- Screenshot baselines: `e2e/visual/__screenshots__/public-pages.spec.ts/{landing,pricing,changelog}-{390,768,1024,1440}-{light,dark}.png`.

## 17. Acceptance criteria

1. No file under `apps/web/src`, `packages/shared/src`, `apps/mobile/src` or `supabase/` names BLIZZY except the eight allowlisted files (§8.1), and no source file holds the path `/blizzy`. **The one exception a lifter can see** is the in-app reminder beside Subscribe on Plan & Billing, shown only to accounts recorded from the campaign and only when Subscribe is offered (RD-D-31). Nothing public names it. The admin overview reads "Creator campaign signups". The enum, migration `9k`, the data and the `BLIZZY` constant are unchanged.
2. The landing renders design §5 in order at 390, 768, 1024 and 1440 px, light and dark, matching the preview and the committed baselines.
3. Every claim on the landing has a ledger row with a dependency, and every non-shipped claim has a fallback.
4. The iPhone is described as a private TestFlight beta for invited testers, with no install link, no App Store claim and no Android line.
5. The privacy line reads "Your training stays private. You choose what friends see."
6. The Free list is the ten shipped lines; the Pro list is the capability lines without import; no price appears on the landing, and with billing off the landing says only "Pro subscriptions aren't on sale yet."; availability comes from the server state.
7. Six typed Help links resolve to web articles, and the Help section links `/help`. The `iphone-and-web` article says "Your Free or Pro plan and billing are managed on the Overload website."
8. All 18 screenshots are WebP captures of the demo account with provenance, within budget, and free of metadata. No real account, email, Settings screen, "Staging" or "Tester" appears. The demo handles start with `overload`, and both signup and a username change refuse that prefix.
9. The social image is a 1200 × 630 PNG from the committed script, with alt text, the `OverloadLockup` composition and no glow. No web image under `public/` or `src/app/` carries a metadata or C2PA chunk.
10. The phone header has no menu button, and its compact labels are §8.5's.
11. The changelog's empty state no longer says the product hasn't launched.
12. The Closeout (this spec and PR 4's description) answers the brief's thirteen items with evidence. The runbook lists every Production gate and step, including the mobile API compatibility check and the held release notes. Nothing in Production changed.

## 18. Explicit non-goals

- A store listing, a public TestFlight link, a waitlist, a newsletter.
- Video, animation beyond the reveal, carousels.
- Changing any app screen or tour, any release note beyond the Help & guides note's interim body (RD-D-61), or any help article beyond the one `iphone-and-web` sentence (§8.8).
- Changing pricing logic, billing, entitlements or the free-Pro period.
- Renaming BLIZZY identifiers or data.

## Resolved Decisions

| # | Decision | Rationale and authority |
|---|---|---|
| RD-D-1 | Folder `o2-d-landing-integration/`; the milestone description tracks progress; commits cite "(O2-D)". | README RD-1; Linear at its issue limit (B and C precedent). |
| RD-D-2 | **Client scope: web.** ~~The iPhone is photographed only: no code, no OTA, no build.~~ **Amended (review of #525):** no native code and no build; the one shared Help sentence (RD-D-50) reaches the staging app by a staging OTA, and phone images are web captures by default (RD-D-59). | README slice table ("D … Web"); brief §12. |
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
| RD-D-21 | **The OG image is composed by a committed Playwright script** from tokens, the shipped lockup and a real capture: reproducible, no new dependency. **Amended (review of #525):** the lockup is `OverloadLockup`'s composition (RD-D-58), not `overload-logo.png`. | Brief "reproducibly"; CLAUDE.md library rule. |
| RD-D-22 | **Captures are committed as WebP (quality 90) through `sharp`**, a direct dependency already; 2× pixel density; at most 400 KB each; the plain `<picture>` mechanism stays. | Smaller than PNG at 2×; no image service needed; Pitch 20 review findings 3 and 4. |
| RD-D-23 | **New captures live in `public/marketing/screens/o2/`**; the 2026-11-04 PNGs are deleted in PR 3. | They show the retired UI; repository assets, not data. |
| RD-D-24 | **A caption or alt text says "iPhone" only for an iPhone capture** (`client: "ios"`); a web phone capture stands in for interaction-only iPhone states and is captioned neutrally. | Brief "Ensure marketing never advertises …"; `overload-visual-review` (the simulator cannot tap). |
| RD-D-25 | **Two dedicated demo accounts** (`o2-d-demo@example.com` "Sam Rivera"; `o2-d-demo-friend@example.com` "Jordan Lee"), `standard` story, Pro comp, created on the capture day; the names are the design vocabulary's fictional ones. **Amended (review of #525):** the handles `sam_lifts` and `jordan_lee` are replaced by `overload_demo_sam` and `overload_demo_jordan` (RD-D-52), and the first and last names are set before any capture (RD-D-54). | Owner rule "only a dedicated demo account"; `overload-ui-design` mock vocabulary; dev-test-account rules. |
| RD-D-26 | **Web captures come from the Vercel preview of PR 3's branch** (staging, `overload-dev`), never a local build against another database and never Production. | Owner "web captures … through the Vercel preview"; CLAUDE.md environments. |
| RD-D-27 | ~~**iPhone captures from the simulator** on the staging development build, status bar overridden; deep-link states by the run, tap states by the owner or the web fallback.~~ **Superseded by RD-D-59** (review of #525). | `overload-visual-review`; verification honesty. |
| RD-D-28 | **The capture script refuses non-test emails**, reads the password file without printing it, and writes only to the shot folder, the OG file and scratch. **Amended (review of #525):** hosts are an allowlist confirmed by `vercel inspect`, not a Production denylist (RD-D-56). | Second-invariant-style tooling guards (demo seed, QA fixture precedent). |
| RD-D-29 | **Provenance gains `client`, `device`, `source`, `commit`, `account: "demo"`**, never an email or id. | Pitch 20 RD-19 provenance; personal-data rule. |
| RD-D-30 | **Admin labels:** "Creator campaign signups" with "Historical: recorded until the campaign page closed"; billing heading "Promotion code" with a historical caption; the code, terms and redemption counts stay. | Brief §10 "Rename outdated admin labels to neutral historical terminology where safe"; the code is a valid discount whose live facts the owner needs. |
| RD-D-31 | **The in-app BLIZZY reminder stays** for accounts recorded from the campaign, only when Subscribe is offered (never while billing is off or the free-Pro period is on). **Amended (review of #525):** acceptance criterion 1 names it as the one exception a lifter can see, and its two files are on the guard's allowlist by name. It is not public, it points to a valid discount, and "Stripe shows whether it applies" stays true if the code ends. | Brief §10 removes *public-facing* language and preserves "existing valid discounts"; OD-12; architecture §12 question 11 left it to the owner (OQ-D-6). |
| RD-D-32 | **Identifiers stay** (`BLIZZY`, `fromBlizzy`, `promoReminder`, the enum); only words a person reads change. | Renames are churn with no reader; tests and data pin them; "Nothing that is shipped stops working". |
| RD-D-33 | **Correct the pipeline guide** (50% → 25% for three months); historical pitch docs stay as written; no planning doc needs a change for BLIZZY. | Architecture §11 "Correct the docs to match the code"; CLAUDE.md "Do not edit `docs/planning/`" (the checklist already says 25%). |
| RD-D-34 | **Extend the BLIZZY guards** to every public surface, including the iPhone source and shared content, and pin what is kept. **Amended (review of #525):** the guard reads all of `apps/web/src`, `packages/shared/src`, `apps/mobile/src` and `supabase/`, with an allowlist of eight exact paths that must each exist, and pins that `/blizzy` stays non-public (§8.1). | Architecture §11 "Tests that guard the removal: keep"; first-run regression safety. |
| RD-D-35 | **Changelog empty state** "No public release notes yet." / "Signed in, you'll find every update to Overload in the app under What's New."; no public entry in D (OQ-D-2). | Signup is open, so "almost here … launch" is false; making an entry public is an owner choice at release. |
| RD-D-36 | **Visual baselines** in a new `public-pages.spec.ts` at the eight projects; pricing and changelog in PR 2, landing in PR 3; regenerated from the Vercel preview. | README RD-8; owner "Visual baselines are regenerated from the Vercel preview". |
| RD-D-37 | **Mask the server-resolved parts** (CTA and availability) in baselines; their states are unit-tested. | Baselines must not depend on a deployment's env; `overload-visual-review` "masks for anything … that can't be fixed". |
| RD-D-38 | **Motion:** keep `Reveal` with its reduce path; remove hover lifts, the grid backdrop and the blue radial wash (use `canvasWash`). | Layered restraint; OD-15; design contract §8. |
| RD-D-39 | **No guidance changes** (tour, What's New, help articles): D changes no in-app surface a lifter uses; the admin is the owner's. **Amended (review of #525):** one Help sentence changes (RD-D-50); still no tour step and no What's New entry. | CLAUDE.md guidance rule applies to visible changes in the app; `overload-onboarding`. |
| RD-D-40 | ~~**The brief §13 report is `acceptance.md`**~~ **Amended (review of #525): the brief §13 report is this spec's Closeout**, written by PR 4 and copied into PR 4's description, as B and C did; no `acceptance.md` exists. The runbook holds only the owner's steps. | CLAUDE.md "Do not write a run report … The only run document is the runbook"; B and C closeout precedent. |
| RD-D-41 | **PR 4 runs the full suite on the final staging head** (§12.1), the integration suite alone; every check not run is reported as not run. | CLAUDE.md verification honesty; memory: integration times out beside builds. |
| RD-D-42 | **A4c is a release gate.** `CLAUDE.md` makes A4b and A4c "both required before its Production promotion"; A4c is not built (draft spec, no `9y`). The release waits for A4c (preview, owner approval, migration review, `9y`) or a written owner waiver. The landing never mentions units either way. | CLAUDE.md status paragraph; README A4c row; brief §12. |
| RD-D-43 | **The 2.0 iPhone UI needs a new TestFlight build**: A1 added a native module (`react-native-svg`) and bundled fonts, so Production runtimes of builds 1.0.0 (3) to (5) cannot take the 2.0 bundle by OTA. Production OTAs after the release target the new build's runtime; old builds keep their UI and words. | README RD-4, RD-5; design contract §12; C runbook §3 item 1. |
| RD-D-44 | **Re-dating** (**amended by RD-D-61**, review of #525: the notes are held for release B, except the cutover note): every provisional 2.0 note (`2026-12-08-add-exercise-any-workout`, `2026-12-09-iphone-plan-builder-spotlight`, `2026-12-09-every-lift-in-history`, `2026-12-09-help-and-guides` with `OVERLOAD_2_NOTE_ID`, `2026-12-10-clearer-free-and-pro`, `2026-12-14-your-profile-and-friends`, `2026-12-15-choose-what-friends-see`) moves to the Production day, id with date; the A5 note's date is the invitation cutover. | Each note's own comment; A5 RD-A5-38; C runbook §5. |
| RD-D-45 | **The README D row and the milestone** are updated in PR 4; this docs PR sets the milestone plan. | README status table practice. |
| RD-D-46 | **CTA rules unchanged:** `resolveCta` (public, invite, closed, signed in) and the trial note stay; only a compact header placement is added. | Pitch 20 RD-5/RD-6; CLAUDE.md signup rules (the invite path is legacy and untouched). |
| RD-D-47 | **Public header gains Help** at md+ (Pricing · Help · Changelog). | Brief §10 "Help Center links"; OD-4 Help in desktop navigation. |
| RD-D-48 | **Landing metadata unchanged** except the social image; `SITE_DESCRIPTION` stays true. | Smallest change; the description makes no 2.0 claim. |
| RD-D-49 | **C9 reads "Fix a finished workout later from History: nothing changes until you save, and nothing is deleted."** The old "nothing is deleted or overwritten" was false, because Edit workout changes logged values in place when the lifter saves. | Review of #525; `saveWorkoutEdits` applies the whole draft on save and never deletes (CLAUDE.md "Workout state rules"); brief §10 "never advertises" untrue claims. |
| RD-D-50 | **C24 reads "Your Free or Pro plan and billing are managed on the website."** The `iphone-and-web` Help article has the same ambiguity ("Plans" is also the training-plan word, and the iPhone builds plans since A4b). PR 2 changes that one paragraph to "Your Free or Pro plan and billing are managed on the Overload website." (§8.8). It reaches the staging app by a staging OTA if the staging token is configured, or by the next one otherwise. | Review of #525; `overload-help-content`; CLAUDE.md review loop (a run may publish to the Expo `staging` channel). |
| RD-D-51 | **The landing's billing-off line is "Pro subscriptions aren't on sale yet."** (`LANDING_NOT_ON_SALE`), passed to the shipped `ProAvailability`. `/pricing` keeps "… These are the prices when they are.", which is true only where prices show. A unit test pins both. | Review of #525; RD-D-15 (no price on the landing). |
| RD-D-52 | **Demo handles `overload_demo_sam` and `overload_demo_jordan`**, inside the `overload` prefix that signup reserves. PR 1 closes the one way a Production account could still take them: `updateProfile` refuses a username *change* to any name `isReservedUsername` reserves, with the neutral words, and an existing holder keeps its name (§8.9). `dev-test-account` sets the handles on `overload-dev` only, because it validates with `checkUsername` and never with the prefix rule. This was checked for this review. | Review of #525 (handles no real account can hold); CLAUDE.md signup defenses ("reserved usernames … anything starting with `admin` or `overload`"), tightened, never loosened; RD-B-93's change-only rule. |
| RD-D-53 | **Before the release, and again after release A deploys, the owner runs a read-only Production check that no profile holds either demo handle** (until PR 1's rule is live on Production, an account can still rename itself to one), along with a count of existing usernames that start with `overload` or `admin` once separators are ignored (runbook G12). An existing holder is reported. It is not renamed. | Review of #525; CLAUDE.md "operator tasks … read-only first"; the B precedent for `find` and `blocked`. |
| RD-D-54 | **The demo accounts' first and last names are set to Sam Rivera and Jordan Lee through Settings before any capture.** `provision.ts` writes "Staging Tester". The script stops if Today's greeting lacks "Sam". It refuses any capture whose text, alt, aria-label or title contains "Staging", "Tester" or an email, and the manifest test applies the same rule to captions and alt text. | Review of #525; personal-data and truth rules. |
| RD-D-55 | **No image carries metadata.** The capture script never calls `sharp`'s `withMetadata`, `keepMetadata`, `keepExif`, `keepXmp` or `keepIccProfile`. `image-metadata.test.ts` refuses PNG `eXIf`, `tEXt`, `iTXt`, `zTXt` and `caBX` chunks and WebP `EXIF` and `XMP ` chunks under `apps/web/public` and `apps/web/src/app`. PR 3 removes the `caBX` chunk from the seven shipped web PNGs that keep their pixels, copying every other chunk byte for byte, and the OG image is replaced. This is decided rather than left to the owner because the strip changes no pixel and the test needs it. | Review of #525; personal-data rule (provenance metadata can carry tool and account details); verified chunk scan of `public/` and `src/app/` for this review. |
| RD-D-56 | **The capture host check is an allowlist:** the staging branch alias, or `overload-training-git-<branch>-<scope>.vercel.app` with a branch other than `main`. A host that passes is confirmed with `vercel inspect`: its target must not be `production` and its state must be `READY`. Any error refuses the run. The Production `vercel.app` aliases are listed once by PR 3 and pinned in the unit test, because the code names none (`auth-redirect.ts` allows all of `*.vercel.app`). | Review of #525; CLAUDE.md environments ("never at production"); the QA-fixture and dev-test-account guard precedent (refuse unless known-safe). |
| RD-D-57 | **The `help` shot is `/you/help`**, the signed-in Help & guides inside the app, which the landing's Help section describes. It is not the public `/help`. | Review of #525; A5 routes (`app/(app)/you/help`). |
| RD-D-58 | **The OG lockup is `OverloadLockup`'s composition:** `overload-mark.png` plus "Overload" in the `text` token on the dark canvas. It is taken as a transparent element capture of the shipped component from the preview, so the word is the deployment's own Geist, never retyped. The black `overload-logo.png` and the glow icon are not used. | Review of #525; design §6.1 "the shipped lockup, never redrawn"; OD-15 no glow. |
| RD-D-59 | **Every phone frame is a web phone capture by default**, captioned without "iPhone". Real iPhone captures are an optional owner step. A run never starts, stops or uses Metro, a simulator or a device, and builds nothing. | Review of #525; owner rules (Metro untouched); `overload-visual-review` and CLAUDE.md verification honesty. |
| RD-D-60 | **Release step 1 depends on #460.** If #460 has merged, `main` holds `2026-12-07-card-video-trim` and `2026-12-07-workout-corrections`: take `main`'s `entries.ts` for them and drop staging's provisional `2026-12-06-*` copies. If #460 is still open, drop staging's two `2026-12-06-*` entries from the release branch. They belong to #460 and build 1.0.0 (5), not to 2.0. If 1.0.0 (5) never reaches testers before the 2.0 build, #460 is closed and its two notes join release B, re-dated. | Review of #525; #460's own body ("Draft until … 1.0.0 (5) is confirmed available"); its sync note. |
| RD-D-61 | **iPhone-facing release notes are held until the 2.0 TestFlight build is in testers' hands** (release B), as #449/#450 and #458/#460 did. The release notes reach every installed build through `GET /release-notes`, so publishing them with the web would tell builds 1.0.0 (2) to (5) about screens they lack. The six provisional 2.0 notes stay out of release A. **The one exception is the invitation's cutover note**, `…-help-and-guides`: the A5 invitation and its note-id guard (`help-invitation.test.ts`) require it, and the invitation is the web's 2.0 announcement. Release A therefore carries it, re-dated to release A's day (with `OVERLOAD_2_NOTE_ID`). **Amended (re-review of #525):** the reword is done on staging by PR 4, not only in the release branch. PR 4 changes the body to "Help & guides is on the web: open ? on You to search in your own words, follow short guides with links into the app, or replay a short tour. It comes to iPhone with the next TestFlight build." and updates the pinned words in `help-invitation.test.ts` (the "A5's entry is design §23's words" case) to match, so staging and the release carry the same tested text. Release A then only re-dates the id, the date and `OVERLOAD_2_NOTE_ID`. The note is not significant, so no dialog opens. Release B adds the six held notes, re-dated to the day the build is available, each ending "Testers can update in TestFlight." It also corrects the Help & guides note in place (same id) back to A5's words, because by then the sentence about the next TestFlight build is no longer true. Between A and B, a tour finished on an old iPhone build spends the web's 2.0 invitation (RD-A5-39); that is accepted and noted for the owner. | Review of #525; release precedents #449/#450, #458/#460; A5 RD-A5-38 (cutover = the day 2.0 reaches Production); stop condition 2 avoided (no planning doc contradicted). |
| RD-D-62 | **Mobile API backward compatibility is a release gate (G11).** Every endpoint added or changed in A3b, A4b, B and C is checked against the commits of builds 1.0.0 (2) to (5) before the release PR opens: fields, enums, request shapes and new endpoints (§14). A break is fixed additively or covered by the minimum-version raise. | CLAUDE.md "A release that includes the mobile API also needs a backward-compatibility check against the app versions in the wild". |
| RD-D-63 | **Every `2.0` ledger row has a typed fallback** (`reword`, `remove` or `inseparable`). C2, C3, C4 and C7 are inseparable from A1 to A3. A4 and A6 are inseparable too, because the captures and the page's own lists depend on them. C8, C12, C13, C14 and C15 have fallbacks, and B and A4b are covered (§7). `marketing-claims.test.ts` enforces it. | Review of #525; brief §10 "never advertises unshipped functionality"; CLAUDE.md Production promotion step 2 (only approved changes). |
| RD-D-64 | **`PLANS_SUMMARY` is removed** in PR 2. Its only reader is the shipped landing, so it becomes dead code once the lists replace it. The earlier claim that pricing metadata reads it was wrong. | Review of #525; grep of `apps/web/src` and `tests` for this review. |
| RD-D-65 | **`BANNED_PHRASES` is unchanged** (nothing added). The platform and unit truths are word-bounded patterns over the rendered landing (`\bkg\b`, `\bunits?\b`, `\bphotos?\b` …), so "community" cannot trip `unit`. | Review of #525; a phrase list cannot hold a negated "isn't on the App Store". |
| RD-D-66 | **Help link ids are a typed union** (`LandingHelpArticleId`, the six shipped web ids), so a misspelling fails the typecheck. A test still resolves each id against the catalogue, because `HelpArticle.id` is a plain `string` in the shared types. | Review of #525. |
| RD-D-67 | **Compact header labels:** public "Sign in" plus "Create account"; legacy invite "Sign in" plus "Join"; closed "Sign in" only; signed in "Open Overload" only. The hrefs are `resolveCta`'s, and each accessible name equals its visible label. | Review of #525; the preview's phone header; RD-D-46 (rules unchanged). |
| RD-D-68 | **The OG link-preview check is unverified until Production.** No unfurl tool reaches a protected preview, so staging checks the file directly, and the unfurl is release step 9. The Closeout reports it as unverified. | Review of #525; CLAUDE.md verification honesty. |
| RD-D-69 | **PR 4 reconciles stale slice status lines** against the README (A4's "In review (docs only; nothing is built)"), changing only the Status line and citing the README row. | Review of #525; README status table practice. |
| RD-D-70 | **C22's and C9's evidence names build 1.0.0 (5) and #460 honestly.** Builds (3) and (4) are available to testers. (5) is uploaded and waits on the owner's App Store Connect steps and #460. Neither sentence names a build, so both stay `shipped`. | Review of #525; memory record of build (5); #460. |
| RD-D-71 | **18 WebP screens** (not "about 26"), under 5 MB in total. | Review of #525; §9.3 count. |
| RD-D-72 | **G5 reads "in a separately approved release"**: correcting Production's 27B-era privacy text is its own owner-approved Production change, not something D or this runbook does. | Review of #525; CLAUDE.md "Production … require explicit owner approval". |
| RD-D-73 | **The guard's `supabase/` is the tracked `apps/web/supabase/`**, and the root `supabase/` is scanned too when a local CLI has made one. The walk skips the git-ignored `.temp` and `.branches` (local Supabase CLI state; `.temp` holds a local runtime's secrets) and `node_modules`, by name. A test confirms the four tracked roots are actually scanned. | PR 1; the repository root `supabase/` holds only git-ignored CLI state, and the tracked config is `apps/web/supabase/config.toml` (CLAUDE.md "Paths": web paths are relative to `apps/web`). |
| RD-D-74 | **The admin billing caption** sits under the Redemptions line and before the recent-redemptions list, in the card's existing caption style (`text-xs text-muted-foreground`). The admin pages are not restyled in D. | PR 1; preview "admin" order; design §9 "Nothing else on either page changes". |
| RD-D-75 | **A rename refuses every name `isReservedUsername` reserves**, so the exact signup-only words (`billing`, `team` and the like) are now refused on a change too, not only the `admin`/`overload` prefixes. `isRouteReservedUsername` stays exported for its unit test and is no longer called. | PR 1; spec §8.9 "every name `isReservedUsername` reserves … replaces the `isRouteReservedUsername` call". |
| RD-D-76 | **"`/blizzy` stays non-public" is checked by route pattern:** every `page` and `route` file under `src/app` is turned into its URL pattern (route groups and slots dropped; `[x]`, `[...x]` and `[[...x]]` honoured), and none may serve `/blizzy`; `next.config.ts` may not name it. A folder-name check alone would miss a top-level dynamic segment. | PR 1; spec §8.1 "no `page.tsx`, `route.ts` or redirect … serves it". |
| RD-D-77 | **The pipeline guide's BLIZZY cell is replaced whole** by §8.1's words; its old tail ("The pitch verifies how Stripe counts months") is dropped, because Pitch 19 verified it and the `BLIZZY` comment in `lib/billing/config.ts` records the answer. | PR 1; spec §8.1 table; RD-D-33. |
| RD-D-78 | **The BLIZZY guard's walk is strict (review of #526):** the `.temp`, `.branches` and `node_modules` skips apply only under the two `supabase` roots, so a folder of that name anywhere in `src` is still read; a symbolic link in any guarded root fails the test rather than being skipped or followed; and `apps/web/public` is scanned too, binary files included (read as bytes). **Amends RD-D-73.** Scanning `public` is safe: 37 files, about 21 MB, none naming BLIZZY, and a six-letter case-insensitive match by chance in image bytes is negligible. | Review of #526; RD-D-34 (a guard should fail closed, not skip silently). |
| RD-D-79 | **The iPhone Help billing guard admits exactly two sentences:** the 21j sentence (`IPHONE_BILLING_SENTENCE`, `check-your-plan`, unchanged) and `iphone-and-web`'s new one, exported as `IPHONE_AND_WEB_BILLING_SENTENCE`. `help-catalog.test.ts`'s "billing words on iPhone" case maps each article to its allowed sentence; the new sentence passes the full purchase-word set. | PR 2; RD-D-50 changes a sentence that A5's guard pinned to the 21j words, so the guard is narrowed to the two sanctioned sentences rather than loosened. |
| RD-D-80 | **A pending frame keeps the shipped words and label** ("Screenshot coming — captured from demo data before launch.", `role="img"`, "Screenshot not yet captured") inside the restyled frame, at its form's capture aspect (390 × 844 phone, 1440 × 900 desktop) instead of the shipped 4:3, so nothing moves when PR 3 fills it. | PR 2; spec §8.4 "the shipped labelled pending frame"; §9.5 frames; §15 pending frames until PR 3. |
| RD-D-81 | **`public-pages.spec.ts` in PR 2 holds `/pricing` and `/changelog` only.** The landing case is added by PR 3 with the captures. A landing case in PR 2 would be baselined with pending frames on the owner's regeneration. | PR 2; §11.3 "the landing baselines in PR 3 … never baselined with pending frames". |
| RD-D-82 | **The landing's `ModeCta` (hero and closing card) shows "Sign in" beside the primary action** when it is not already primary, with the state's note under them, as design §5.1 and the preview draw. The closing card centers them (`align="center"`). The hero arrow is dropped (`arrow-right` is not in the icon map). `resolveCta` is unchanged. | PR 2; design §5.1, §5.11; RD-D-46. |
| RD-D-83 | **`data-visual-mask` wraps every `ModeCta` placement and `ProAvailability`.** The shipped `help-public.spec.ts` is not changed: its baselines change with the header and footer, and the owner regenerates them. | PR 2; §11.3 masks; RD-D-37. |
| RD-D-84 | **`SectionLabel` accepts `as="p"`** (additive), so a section label above its `h2` is not a heading. | PR 2; design §12 "each section labelled by its h2"; §15 SectionLabel. |
| RD-D-85 | **The public header and footer use the landing's 1200 px container** (16 / 24 / 32 px padding). At md+ the links are Pricing · Help · Changelog with no Home link, because the lockup links home. "Sign in" is the quiet button. The footer links get 44 px targets. | PR 2; design §6.1, §6.2, §10; preview header. |
| RD-D-86 | **The changelog imports `lib/marketing/copy` for `CHANGELOG_EMPTY`.** Its import allowlist in `public-changelog.test.tsx` adds it, and the purity check now covers `copy.ts` too (no server, session or data import). | PR 2; §8.3 places `CHANGELOG_EMPTY` in `copy.ts`. |
| RD-D-87 | **The hero is not wrapped in `Reveal`**, so it paints at once; the feature sections, plan cards, boundary and closing cards reveal once. | PR 2; design §11; the hero is the first view. |
| RD-D-88 | **`HERO` and `FINAL_CTA` carry `claims` too** (C1 and C2; C25), so `marketing-claims.test.ts` finds a carrier for every ledger row. `LANDING_SECTION_ORDER` pins design §5.12's order. | PR 2; §11.1 "every ledger row is used". |
| RD-D-89 | **Alt text stays general until PR 3** (no block name, week or weight it cannot yet see). When a pair shows the same screen in both forms, the phone image's alt adds "The same screen at phone width.", so each image is described on its own. | PR 2; design §7, §12; RD-D-54. |
| RD-D-90 | **The Reduce Transparency guard loses its landing exemption.** `components/landing/` is gone, so no file may use `backdrop-blur` outside the glass utility, and the test checks that the folder stays gone. | PR 2; RD-D-10; A6 RD-A6-22 left the exemption to D. |
| RD-D-91 | **A pending desktop frame under a pair's phone frame keeps its words in the visible part:** the label gets `pr-[40%]` there (`underlay`), so the phone (36 % of the pair, about 30 to 36 % of the desktop frame) never covers it. Frames outside a pair are unchanged. | Review of #527 (visual check at 1440 px: "…demo data b"); RD-D-80. |
| RD-D-92 | **The hero preloads the frame a visitor sees first, per width and scheme:** the phone capture below md and the desktop capture from md, each with `media` "(max-width: 767px)" or "(min-width: 768px)" plus the scheme, `as: "image"` and `fetchPriority: "high"`, through React's `preload`. Every `<img>` is `loading="lazy"`, so a frame CSS hides never downloads (an eager image downloads even when hidden). The two visible-first frames carry `fetchPriority="high"`. Nothing is preloaded while a shot is pending. | Review of #527 (the eager image was the phone frame, hidden from md); spec §9.5's one-download rule. |
| RD-D-93 | **Below 360 px the public header shows the mark alone** (`OverloadLockup markOnly`, named "Overload"), so the lockup, "Sign in" and "Create account" fit at 320 px. The preview measured `scrollWidth` 340 at 320 px; 360 and up keep the full lockup. | Review of #527; design §10 "no horizontal overflow at any width"; the lockup component's own mark-only form. |
| RD-D-94 | **The Pro plan's heading reads "Pro" once:** the chip inside its `h3` is `aria-hidden`. The chip beside a section label ("The call") stays readable. | Review of #527 ("Pro Pro"); design §12. |
| RD-D-95 | **C2, C3, C4 and C7 are held with A1, A2 and A3** (`slices: ["A1", "A2", "A3"]` each), as RD-D-63 says; PR 2's first version listed narrower sets. | Review of #527; RD-D-63. |
| RD-D-96 | **PR 3 replaces both staging-only words:** it fills every pending frame, so "Screenshot coming — captured from demo data before launch." leaves the page, and it re-checks the hero caption against the captures (§9.5 keeps "Example data from a demo account." unless the captures make it untrue). Until then both are on staging only. | Review of #527; RD-D-80; §15 (PR 2 may merge before PR 3). |
| RD-D-97 | **Below 640 px the landing's two actions stack full width (52 px tall)**, and sit side by side from 640 px. This deviates from the preview, which draws them side by side at 390 px: full-width targets are easier one-handed, and "Create an account" beside "Sign in" would not fit at 320 to 360 px. | Review of #527; design §10 "Buttons are at least 44 px tall (primary 52 on phones)"; CLAUDE.md one-handed use. |
| RD-D-98 | **`Reveal` follows design §11:** an 8 px rise and fade with the `standard` preset (200 ms, `ease-standard`), once, and nothing under Reduce Motion. This amends §8.4's "unchanged behaviour" for the moved component (it was 20 px over 700 ms, ease-out). | Review of #527; design §11; the shared motion presets. |
| RD-D-99 | **`public/images/landing/README.md` says at its top that the photos are retired and unreferenced**, kept until OQ-D-1 is decided. | Review of #527; RD-D-10, OQ-D-1. |
| RD-D-100 | **Sam has one goal, Barbell Bench Press 225 lb × 5,** entered through the goal form by the capture script's `--setup` as Sam's own write on `overload-dev`, so Today's Goals card shows a goal (86 %, e1RM 228 of 263 lb) instead of "No active goals". Nothing else is added to either account. | PR 3; design §7 ("Spotlight and Goals in the right column"); §9.1 "the data the shots need"; RD-D-54 (the accounts' own writes through the app). |
| RD-D-101 | **The pending frame is removed, not just unused.** Every form the landing draws is captured, so `ScreenshotFrame` loses its pending frame, its words and the `underlay` prop; a form with no capture draws nothing. `marketing-pages.test.tsx` pins that every frame on the rendered landing holds a capture, and `marketing-hero-images.test.tsx` that the words are gone. The hero caption "Example data from a demo account." stays: every capture is the demo account. Amends RD-D-80 and RD-D-91. | PR 3; RD-D-96. |
| RD-D-102 | **The forbidden-text check allows Overload's own support address** (`…@overloadtraining.app`, shown in Help & guides) and refuses any other email, plus "Staging" anywhere, "Tester" as a whole word (so "invited testers" passes), `@example.com`, either demo email and `.overload-dev`, all ignoring case. | PR 3: the first `help` capture was refused for the support address, which is the product's, not a person's; RD-D-54. |
| RD-D-103 | **The 18 captures and the OG lockup come from the staging alias** (deployment `dpl_GryEFogh23kNngKwiC8PeXC1XpNa`, staging `6e8492d0`), which the RD-D-56 allowlist accepts and `vercel inspect` confirmed READY and not Production. PR 3 changes no app screen, so its own preview serves the same screens; the landing baselines, which do change, come from PR 3's own preview. Amends RD-D-26's "the Vercel preview of PR 3's branch". | PR 3; RD-D-56; the owner's run brief ("the PR's preview, or the staging alias"). |
| RD-D-104 | **Production hosts pinned** (read-only `vercel inspect https://overloadtraining.app`, 2026-12-15): `overloadtraining.app`, `www.overloadtraining.app`, `overload-training-three.vercel.app`, `overload-training-<scope>.vercel.app` and `overload-training-git-main-<scope>.vercel.app`, plus the spec's `overload-training.vercel.app`. The allowlist refuses each by pattern; `PRODUCTION_HOSTS` also refuses them by name and the test pins the list. | PR 3; RD-D-56 ("listed once … pinned in the unit test"). |
| RD-D-105 | **Alt text describes what each capture shows.** The Spotlight features Standing Military Press (its deload call), not Barbell Bench Press, because the Spotlight chooses the lift. The `profile` capture is the top of You (header, counts, bio, highlights); the What friends see card is below the fold at 390 × 844, so the alt does not claim it. The C14 fallback is unchanged (the Friends section drops the capture). Amends design §7's `profile` description. | PR 3; RD-D-54; design §7 "Alt text describes what the screen shows". |
| RD-D-106 | **Capture waits:** each capture waits for network idle, no visible loading skeleton, fonts, and the images in the viewport (a lazy image below the fold never loads, so it is not awaited). The `history` capture opens the most recent finished workout by its own URL, because a client navigation from `/history` leaves the week before as a placeholder card. | PR 3 (two captures caught loading states and were retaken); §9.2. |
| RD-D-107 | **Starting the workout goes through "Where are you training?"** with the planned gym already chosen (Start logging). Set 1 is logged as 185 × 8 and set 2's weight is focused, as §9.2 says. The demo account keeps that workout in progress. | PR 3; the shipped `/log/start` gym step. |
| RD-D-108 | **The OG file:** the template frame sits at 456, 96 and bleeds off the right and bottom; the Today capture is drawn at 1× of its CSS size, cropped past the sidebar. The lockup capture is 267 × 71 px at device scale 56/22 (the mark 56 px tall). `sharp` re-encodes it as a palette PNG (38 KB), whose only ancillary chunk is `pHYs` (pixel density, not metadata, and not in §9.7's refused list). The mark comes from the deployment's `next/image` file and was checked by eye at 3×. | PR 3; §9.6; RD-D-58. |
| RD-D-109 | **The C2PA strip is a committed tool**, `scripts/marketing-shots/strip-c2pa.ts`: it drops `caBX` only, copies every other chunk byte for byte, and refuses a file that would change otherwise. All seven files kept IHDR and every IDAT byte for byte, and their decoded pixels were compared equal against `HEAD`. `image-metadata.test.ts` tests the strip rule on a synthetic PNG. | PR 3; §9.7 ("PR 3 proves this … and states it in the PR"). |
| RD-D-110 | **The capture script takes `--only <shots>` and `--out <folder>`**, so a single shot can be retaken without re-running the workout. A dry run (no `--execute`) prints the plan of captures and refuses. | PR 3; §9.2 dry run. |
| RD-D-111 | **`docs/marketing/screenshot-provenance.md` is rewritten for the 2.0 set** (environment, accounts, shots, privacy checklist), since the files it described are deleted. | PR 3; RD-D-23; Pitch 20's provenance record. |
| RD-D-112 | **Every public page names the social image** (closes OQ-D-8). `publicPageMetadata` adds `images: [SOCIAL_IMAGE]` to its `openGraph`; `SOCIAL_IMAGE` in `lib/marketing/site.ts` holds the URL `${PUBLIC_SITE_ORIGIN}/opengraph-image.png`, 1200 × 630 and the alt text, which a test keeps equal to `opengraph-image.alt.txt`. The code has no `twitter` card, so none is added (X falls back to `og:image`). The URL is absolute on the canonical origin, like `og:url`, not the relative `/opengraph-image.png`: the first preview of this change emitted `http://localhost:3000/opengraph-image.png`, because the root layout's `metadataBase` falls back to localhost and `NEXT_PUBLIC_SITE_URL` is set in no Vercel environment (names checked with `vercel env ls`). A preview therefore names Production's image, as its canonical and `og:url` already name Production. Amends §9.6 ("`publicPageMetadata` unchanged"). Tests: the helper's `openGraph.images`, and every `(marketing)` page's metadata goes through the helper with no `openGraph` of its own. | Owner decision via the PR 3 review, 2026-12-15; §9.6. |
| RD-D-113 | **Review hardening of the capture tools.** (1) One route handler per context, `previewRouteHandler` in `guard.ts`: it aborts the toolbar (`TOOLBAR_URL`) and adds the Trusted Sources header to the preview host only. Two handlers did not work, because Playwright runs the newest handler first and `route.continue()` ends the chain, so the toolbar block never ran. A unit test drives the handler with a fake route, and a live probe on the staging alias saw the toolbar request aborted. (2) The email exception is exactly `supportEmail()`, not the whole product domain (amends RD-D-102). (3) `--commit` is checked against the commit `vercel inspect` reports, when it reports one (today it reports none, and the run says so). (4) `pageStrings` also reads field values (except passwords) and placeholders. (5) `--setup` turns Jordan's find-me setting off in a `finally`. (6) `image-metadata.test.ts` also refuses `tIME`, any byte after `IEND`, a WebP `C2PA` chunk and any byte after the RIFF size. (7) The OG crop starts at 500 px, so no sidebar hairline shows. (8) The alt-text test refuses "Sam Rivera" and "Jordan Lee" again. | PR 3 review, 2026-12-15; RD-D-54, RD-D-55, RD-D-56. |
| RD-D-114 | **Today's phone capture keeps the floating tab bar clear of the workout button.** The tab bar is shipped UI and stays. The phone is scrolled to the Strength Block card's top (16 px margin), which puts the workout card's button wholly above the bar, and the script refuses if it would not. The retake shows the real state that day: the `workout` capture had started Upper A, so Today says "Upper A is still open" with Resume workout and 1 of 12 sets. `today` (phone and desktop, so the hero pair agrees), `spotlight` and the social image were retaken from the same deployment on the same day, and their alt text says what they show (amends RD-D-105's Today words; the Lat Pulldown waits for the gym's weight, so the alt says three lifts have a call). The phone frame no longer shows the greeting; the desktop frame does. | PR 3 review, 2026-12-15 (coordinator and reviewer visual finding); RD-D-54. |
| RD-D-115 | **R8 on the staging branch deployment is recorded as "Not passed: 11 failures, explained by RD-D-115", never "passed".** All 11 failures are `public-pages` pricing (8 projects) and landing (390 light, 390 dark, 1024 light). The `public-pages` baselines stay as captured from PR previews (free-Pro period off, §11.3) and are compared against PR previews, not against the staging branch deployment while OVE-266's free-Pro period is on there; the trial steps, the Free card line, the FAQ answers and the masked availability block's height are server-resolved and differ. Follow-up: make those visual tests state-independent (mask every free-Pro-dependent block at a fixed height, or render a pinned state); Production's own switch changes the pages the same way. | Coordinator decision, PR 4 (2026-12-15); RD-D-36, RD-D-37; CLAUDE.md verification honesty. |
| RD-D-116 | **G11's version-gate finding is recorded, not fixed in D.** Builds 1.0.0 (1) to (5) all send `X-Overload-App-Version: 1.0.0` (the build number is display-only), so the "minimum 1.0.0 (3)" of A3b RD-A3b-8, §13 step 7 and runbook §4 step 5 cannot be set: 1.0.0 is a no-op and anything higher blocks every installed build. A3b runbook §3 step 2's fallback ("raise the minimum version past it") is impossible for the same reason: if the device check of builds (3) to (5) fails, the only levers are expiring those builds once the 2.0 build is available to testers, or holding A3b (its landing fallback is C8's). The owner decides OQ-D-9 before release A. Every other G11 check passed (Closeout item 12). | PR 4 code comparison (`app.config.ts` and `config/env.ts` at `ee38aa4`, `b23beaa`, `c2f3eb6`, `dccf057`, `2f48887`, `e617f30`; `lib/api/mobile/version.ts`); stop condition 2 avoided: D's own runbook gains a note, no planning doc changes. |
| RD-D-117 | **R7 is the Vercel build, R9 is not run, R6 runs alone.** The owner's rule forbids a local `next build`, so R7 records the PR's and staging's Vercel deployments (`check-client-bundle.mjs` is therefore not run); `npm run test:e2e` starts with `npm run build` (`playwright.config.ts` `webServer`), so R9 is reported as not run. R1 to R4 are re-run on the PR's final head after the RD-D-61 reword. | Owner run rules; §12.1 "a check that was not run is reported as not run". |
| RD-D-118 | **PR 4 reconciles four Status lines with the README:** A4 (built, #486 to #493), A4b (spec front matter and status note: on staging, #478, #479, #481 and #484), A5 (PR 7 merged, #501) and D's own. No other text in an earlier slice's documents changes. **No staging OTA for the RD-D-61 reword:** the iPhone reads note text from `GET /release-notes`, which the web deploy serves; the bundled `entries.ts` is unused at runtime (the iPhone's invitation eligibility comes from the server, `me.tour.overload2Invitation`). The interim words are untrue on the staging iPhone build, which has had Help since A5's OTAs; RD-D-61 accepts this, because the note exists for release A's installed builds. | RD-D-69; README status table; `apps/mobile/src/api/account.ts` E4. |

## Open Questions

Each is also in the owner notes (runbook §5). None blocks PR 1 to PR 4: each has a default. OQ-D-9 is added by PR 4.

- **OQ-D-1 — Landing photos.** Delete the six `public/images/landing/*.webp` (about 14 MB) and their README now that nothing references them? Default: keep them in the repository, unreferenced.
- **OQ-D-2 — A public 2.0 release note.** Publish one `audience: "public"` entry on release day so `/changelog` is no longer empty? Default: no. A draft is in runbook §4.
- **OQ-D-3 — Public TestFlight.** Open a public TestFlight link and add a "Get the iPhone beta" button? Default: no; the page states the private beta only.
- **OQ-D-4 — A4c.** Build A4c before the 2.0 release, or waive the `CLAUDE.md` requirement in writing (RD-D-42)?
- **OQ-D-5 — Copy.** Approve the landing words in design §5 (or edit them in PR 2's review). Note from the review of #527: the hero body's "then makes the call for every lift" doesn't say the call is Pro (on Free a lift shows its best set, not a call). The words are left as design §5 has them; consider "…then, on Pro, makes the call for every lift" or leave it, since the Plans section and the closing card say the call is Pro.
- **OQ-D-6 — The BLIZZY reminder.** Keep the in-app reminder for campaign accounts (default), or remove it now?
- **OQ-D-7 — iPhone asset metadata.** `apps/mobile/assets/icon.png` carries `eXIf` and XMP (`iTXt`), and `splash-icon.png` carries `eXIf`. Strip them (chunk removal, pixels unchanged) in a small staging PR before the 2.0 TestFlight build, which needs a new native build anyway (RD-D-43)? Default: yes, as a follow-up after D; never by OTA, because they are native build inputs.
- **OQ-D-8 — Closed by RD-D-112.** No public page emitted `og:image`, because each page's `openGraph` replaced the root's file-convention image. The owner chose to fix it in PR 3: `publicPageMetadata` now names the image.
- **OQ-D-9 — The minimum-version gate (G11, RD-D-116).** Every installed build reports 1.0.0, so the release cannot raise the minimum to "1.0.0 (3)". Options: (a) expire builds 1.0.0 (1) and (2) in TestFlight before release A (no record shows either is already expired); (b) accept in writing that a build (1) or (2) still on its embedded bundle (no update `3a091d71` applied) shows an added exercise with a made-up 1–N target; (c) give the 2.0 TestFlight build a new marketing version (for example 1.1.0) so later minimum raises can target it. Default: (a) and (c). **A3b's fallback:** A3b runbook §3 step 2 says to raise the minimum past a build that misstates an added exercise; that is impossible too. If the device check of builds (3) to (5) fails, the only levers are expiring those builds once the 2.0 build is available to testers, or holding A3b (and applying C8's landing fallback).

## Owner notes: upstream amendments

Runs don't edit `docs/planning/`. For the owner:

- `docs/planning/pitch-roadmap.md`: the Overload 2.0 rows (README RD-1) include D.
- `docs/planning/prd.md`: the public landing's feature description (Pitch 20) could note the iPhone beta and the privacy line; no acceptance criterion changes.
- `CLAUDE.md`: no change is needed for D. (The status paragraph will need its Overload 2.0 sentence updated at release.) The signup-defense bullet already covers PR 1's rename refusal ("reserved usernames … including anything starting with `admin` or `overload`").

**Notes from the review of #525** (each also in runbook §5):

- **The `iphone-and-web` Help article** said "Plans and billing are managed on the Overload website.", the same ambiguity as the landing's C24. PR 2 fixes both (RD-D-50).
- **C2PA metadata in shipped images.** Eight web PNGs carry a `caBX` (C2PA) chunk: five under `public/brand/`, plus `src/app/icon.png`, `apple-icon.png` and `opengraph-image.png`. The review named `icon.png` and `brand/overload-logo.png`; the scan for this review found the rest. PR 3 strips the chunk without changing pixels (RD-D-55). The two iPhone assets are OQ-D-7.
- **Usernames.** PR 1 makes a username change refuse every name signup reserves (RD-D-52). Before the release, run G12's read-only count. Any existing Production holder of an `overload…` or `admin…` name keeps it.
- **#460 and build 1.0.0 (5)** affect release step 1 (RD-D-60) and the evidence for C9 and C22 (RD-D-70).
- **The 2.0 invitation between releases A and B.** Any tour outcome on or after the cutover spends the invitation, on either client (RD-A5-39). Old iPhone builds (1.0.0 (3) to (5)) have the native tour (21k), so a lifter who finishes or skips a tour there after release A won't see the web's 2.0 invitation. This is accepted: the alternative is holding the web's announcement too. If you'd rather hold it, hold the cutover note with release B, which means release A must change the note-id guard.

## Closeout

Written by PR 4 (§12.3) on 2026-12-15, on `staging` `1fc57a7b` (D PR 3, #528) plus PR 4's own changes (docs, and the Help & guides note's interim words with their test). It answers program brief §13 in order and reports nothing it did not check. Owner checks stay unverified until the owner runs them.

### 1. Design skills and `CLAUDE.md` guidance

- **Phase 0 (#462):** the `overload-design-system`, `overload-visual-review` and `overload-help-content` skills were added. `overload-ui-design`, `overload-mobile-ui`, `overload-cross-platform`, `overload-design-doc`, `overload-onboarding`, `overload-spec`, `overload-ticket-worker` and `overload-review-audit` were updated. `CLAUDE.md` gained the Layered and Overload 2.0 rules. The README holds the binding decisions (OD-1 to OD-16, RD-1 to RD-10).
- **Later amendments:**
  - #475 (OD-15): no glow.
  - #476 (OVE-348): the iPhone plan builder.
  - C PR 1 (#520): the `CLAUDE.md` social boundary for the showcase (C spec §20) and the `overload-design-system` social rules (§21). Security review 1 confirmed both, and review 2 re-confirmed them.
  - C PR 4 (#523): one more `CLAUDE.md` line.
- `CLAUDE.md` needs no change for D. Its status paragraph changes at release (upstream amendments, below).

### 2. Layered tokens and component inventory

- **Tokens:** A1 (#463) put the Layered tokens (color, type, space, radius, elevation, motion and the icon map) in `packages/shared/src/design`. They are the single visual source for both clients. Geist is used on both, and `react-native-svg` was added on iPhone (README RD-2, RD-4).
- **Primitives:** web primitives are in `components/layered/*`, and native ones in `apps/mobile/src/ui`.
- **Enforcement:**
  - `design-tokens`, `layered-design-system`, `contrast-mode` and `button-no-glow` (web);
  - `layered-primitives`, `button-no-shadow-guard` and `button-contrast` (iPhone);
  - the component gallery baselines (`design-system.spec.ts`, regenerated after A4 in #493 and since).
- In R8 the gallery passed at all 8 projects. R8 as a whole is "Not passed: 11 failures, explained by RD-D-115" (item 11).

### 3. Navigation and screen redesigns

- **A2 (#464):** five destinations everywhere (Today, History, Plan, Goals, You), phone-web tabs, the desktop sidebar and the tablet rail.
- **A3 (#465 to #469, #483):** Today with the block card, the workout card and the Progress Spotlight, and the workout screen.
- **A4 (#486 to #493):** History with Exercises, Plan and training resources, Goals, Settings and Plan & access, and progress cards.
- **A4b (#478, #479, #481, #484):** the native plan builder screens on iPhone (create and edit blocks, sessions, planned exercises and planned cardio) over the new keyed and absolute plan-write endpoints.
- **Board comparisons:** each slice compared its screens with its named boards through `overload-visual-review` in its own PRs. The web gallery and public baselines are the standing automated comparison. Screens on a device remain owner checks (item 12).

### 4. Workout improvements and planned-workout Add exercise

- **A3:** the inline set editor inside the exercise card, equipment-sized steppers (OD-13), swipe, the circular progress, Up next and the web summary.
- **A3b (#470, #472, #473; migration `9x`):** add an exercise to a planned workout, for that workout only. `Session` and `SessionExercise` are never written. The added exercise is open-ended, with no target and no call, and it carries the Added tag. Edit workout can add one too. R6 ran `planned-add-exercise.int` and the logging isolation suites (item 11).

### 5. Profile, Friends and granular privacy

- **B (#510 to #518):**
  - You opens on the lifter's own profile: counts, Highlights, Blocks, Workouts and achievements. This data is owner-only.
  - Friends and requests are consolidated.
  - A friend's profile shows profile fields and what was shared between you, nothing else.
- **C (#519 to #524; migration `9z`):**
  - Three opt-in categories, each Only me by default and shown only to accepted friends (OD-16): new-best lift names, the workout count, and the active block's week. They are read through `friendShowcase` and `showcaseFacts`, via an `OwnerReadScope`.
  - Security review 1 (PR 1) and security review 2 (the whole phase, on `6a34e410`) both passed.
  - There is no Public visibility.
- **Status:** both are done on staging, and their device and browser checks are pending (item 12).

### 6. Help Center and onboarding

- **A5 (#494 to #501):**
  - the shared help catalogue and natural-language search;
  - the in-app Help & guides and the public `/help`;
  - contextual "?" sheets, including the one beside a call in a workout;
  - short replayable tours on both clients;
  - the one-time "Overload 2.0 is here" invitation.
- Every later slice added or updated its articles and tour words through its guidance ticket: A6 PR 7, B PR 7, C PR 4, and D PR 2's `iphone-and-web` sentence.
- **PR 4:** the Help & guides note's interim words (RD-D-61). The body now reads "Help & guides is on the web: open ? on You to search in your own words, follow short guides with links into the app, or replay a short tour. It comes to iPhone with the next TestFlight build." `help-invitation.test.ts` pins it.
- **What's New:** the six other provisional 2.0 notes are held for release B (runbook §4).

### 7. Free/Pro verification

- **A6 (#502 to #509):**
  - one shared Free list and one shared Pro list (`proFeatures`);
  - unified Pro notes and locks;
  - both clients fail closed when the plan can't be checked;
  - no purchase words on iPhone.
- **Automated checks:**
  - `entitlement-states`, `entitlement-copy` and `plan-check` (web unit);
  - `fail-closed`, `iphone-words` and `gate` (iPhone);
  - `fail-closed.int`, `free-pro-period.int` and `billing-gating.int` (integration).
  - R4 and R6 ran all of these.
- **The landing:** the Free card is exactly `FREE_FEATURES` (10 lines). The Pro card is "Everything in Free" plus `proFeatures({ client: "web", planImport: false })`. There is no price on `/`. With billing off, the page says only "Pro subscriptions aren't on sale yet." (`marketing-pages`, `billing-features`).
- Server enforcement is unchanged (OD-11).

### 8. Landing-page updates

- **D PR 1 (#526):**
  - BLIZZY is gone from every public surface. The guard allowlists eight files by exact path.
  - The admin labels are neutral.
  - The enum, migration `9k`, the data, the discount and the in-app reminder for campaign accounts are kept.
  - A username change to any name signup reserves is refused (RD-D-52, RD-D-75).
- **D PR 2 (#527):**
  - The eleven-section Layered landing, the compact phone header with no menu, and the changelog empty state.
  - The claim ledger C1 to C25 with typed fallbacks (`CLAIM_LEDGER`, `marketing-claims`).
  - The iPhone private-beta wording and the privacy line.
  - Six typed Help links.
  - The `iphone-and-web` Help sentence. Its staging OTA is `bf83cea2`.
- **D PR 3 (#528):**
  - Two `overload-dev` demo accounts, `overload_demo_sam` and `overload_demo_jordan`.
  - A capture script with a host allowlist, confirmed by `vercel inspect`.
  - 18 WebP web captures with provenance and no metadata.
  - A 1200 × 630 OG image built on the `OverloadLockup` composition. Every public page names it (RD-D-112).
  - C2PA chunks stripped from seven shipped PNGs, pixels unchanged.
  - Landing baselines.
- **OQ-D-8** (no public page emitted `og:image`) is closed by RD-D-112.
- **Unverified:** the OG link-preview unfurl stays unverified until Production (RD-D-68; runbook §4 step 9).

### 9. Migration requirements

- **`9x_planned_added_exercises` (A3b):** applied to `overload-dev` only.
- **`9y_weight_units` (A4c):** **not built.** The A4c spec is a draft under review (OVE-346), and no migration exists.
- **`9z_profile_visibility` (C):** applied to `overload-dev` only.
- **D:** adds none.
- **Order caveat:** Prisma applies pending migrations in name order. If A4c ships after 2.0, `9z` goes first and `9y` is applied later. `migrate deploy` applies an unapplied earlier-named migration; C proved this on the embedded test database only (C RD-C-62).
- **Production:** a backup is taken immediately before migrating, and a human applies the migrations (runbook §4 step 6). The next migration after `9z` needs a prefix that sorts after it (C owner notes).

### 10. Staging web deployment and iPhone build and OTA details

- **Staging web:** Vercel deployment `GQUnz8H8h4qZt9djP73bKTGBBkkE` of `1fc57a7b`, state success (the GitHub `Vercel` status). The staging alias serves it as `overload-training-97o8vf77e…vercel.app` (the R8 run). It runs against the `overload-dev` Supabase project.
- **iPhone:** staging development build 0.1.0 (4) (A1), runtime `0b2196ff5ede4b68a0e0ba9201ef3ad4da939731`. No slice after A1 changed the runtime.
- **Latest staging OTA group per slice:**

  | Slice | OTA | Source |
  |---|---|---|
  | A2 | `68ea6b4a` | README |
  | A3 Spotlight | `01264651` | README |
  | A3b | `55bb9f51` | README |
  | A4b | `0555505a` | README |
  | A4 | `5adbf8ad` | README |
  | A5 | up to `95913804`: PR 3 `e3212c58`, PR 4 `ace604bc`, PR 5 `8e0268fb`, PR 6 `f1b422fe`, PR 7 `95913804` | README; staging channel (`eas update:list`, checked by the main session) |
  | A6 | up to `f78c01e1`: PR 3 `adf52c6b`, PR 4 `80d00a26`, PR 6 `3bfaec80`, PR 7 `f78c01e1` | staging channel (`eas update:list`, checked by the main session); #509's description stops at `3bfaec80` |
  | B | `df71b23c`, `92e8097e`, `8ddd687b` | |
  | C | `d77f3a12`, `e2c5d206` | |
  | D PR 2 | `bf83cea2` | |

- **PR 4 needs no OTA:**
  - The note reword changes `packages/shared/src/release-notes/entries.ts`. The iPhone reads release-note text from `GET /release-notes`, which the web deploy serves, so the staging app shows the new words once this PR is deployed.
  - The bundled copy of `entries.ts` is unused at runtime: the invitation's eligibility, and so its cutover, is computed on the server (`me.tour.overload2Invitation`).
  - The interim words ("It comes to iPhone with the next TestFlight build") are untrue on the staging iPhone build, which has had Help since A5's OTAs. RD-D-61 accepts this: the note is written for release A, when installed TestFlight builds lack Help.
  - `fingerprint-inputs.test.ts` passed in R4 on this PR's head, and no fingerprint input changed.
  - The next staging OTA carries the bundled copy along with everything else.
- **Production builds:** no Production build, OTA or TestFlight step was taken.

### 11. Test results, independent reviews, accessibility

**§12.1 on this PR's head** (`staging` `1fc57a7b` plus PR 4's docs and the RD-D-61 reword):

| # | Check | Result |
|---|---|---|
| R1 | `npm run format:check` | Passed: "All matched files use Prettier code style!" |
| R2 | `npm run lint` | Passed: 0 errors, 2 warnings. Both predate PR 4: an unused `_last` in `apps/web/src/lib/logging/history-week.ts` and an unused `eslint-disable` in `packages/shared/src/social/validate.ts` |
| R3 | `npm run typecheck` | Passed: web, mobile and shared |
| R4 | root `npm test` | Passed. iPhone: 100 suites, 1,779 tests. Web and shared: 278 suites, 5,358 tests. `verify:workspaces`: 23 of 23 |
| R5 | iPhone alone | Not needed: R4's iPhone run did not time out |
| R6 | `npm run test:integration`, run alone on the embedded Postgres | Passed: **151 suites, 2,590 tests**, in 10 min 9 s, on `1fc57a7b` with PR 4's two code-tree changes (the note and its test). It ran alone, with nothing else running beside it. It covers the isolation suite, the mobile API registry, logging integrity, A3b, A4b, B, C and D PR 1's rename refusal |
| R7 | Build | **The local `next build` was not run** (owner rule: no local build). The Vercel build stands in. Staging `1fc57a7b` is deployment `GQUnz8H8h4qZt9djP73bKTGBBkkE`, success. This PR (#529) at `805816c5` is Vercel deployment `6Uootqwy6TWU5CAoGeMsksWJXzmh`, `SUCCESS` (`gh pr view --json statusCheckRollup`). The review-fix head `3d18b553` is deployment `QRcuvGCeBZbbfNxMi1z633auZp4q`, success; the final head's result is in #529's description. `check-client-bundle.mjs` runs only in a local build, so it was not run |
| R8 | Visual | **Not passed: 11 failures, explained by RD-D-115.** Run by the main session on 2026-12-15 against the staging deployment of `1fc57a7b` (`overload-training-97o8vf77e…vercel.app`, Ready), with no snapshot update: `public-pages`, `help-public` and `design-system` (gallery) at the 8 projects, and `keyboard`, which runs only in `1440-light` by design. 62 passed, 63 skipped (49 keyboard skips, one for each other project, and 14 `help-public` redirect skips), 11 failed. Every failure is in `public-pages.spec.ts`: `pricing` at all 8 projects and `landing` at 390 light, 390 dark and 1024 light. `help-public`, the gallery and `keyboard` passed. Cause: the deployment's state, not a code defect: the staging branch deployment has OVE-266's free-Pro period on and the PR previews the baselines came from do not, so the trial steps, the Free card line, the FAQ answers and the masked availability block's height differ |
| R9 | `npm run test:e2e` | **Not run.** `playwright.config.ts`'s `webServer` runs `npm run build && npm run start`, which is a local `next build` (owner rule). Auth redirects and public routing keep their unit coverage, which R4 ran (`auth.test.ts`, `public-accounts-routes.test.ts`, `mobile-api-proxy.test.ts`, `marketing-routing-cta.test.ts`) |

- **Earlier gaps R6 closes:** B's closeout recorded that its full integration suite ran only on #512. C's ran on PRs 1, 2 and 4. R6 is the first full integration run across A1 to D together.
- **Independent reviews:**
  - Every slice PR had an independent reviewer agent (README RD-10). Their findings are recorded as Resolved Decisions in each spec: for example, A5 RD-A5-38 onward; A6 RD-A6-41 to 52; D RD-D-49 to 72 (#525), RD-D-78 (#526), RD-D-91 to 99 (#527) and RD-D-113 to 114 (#528).
  - C passed security reviews 1 and 2.
  - PR 4's own review is the reviewer's read of this Closeout against the evidence (§15).
- **Accessibility:**
  - Web: the keyboard visual spec passed in R8, and `web-accessibility-guards`, `contrast-mode` and `layered-design-system` (focus, contrast, Reduce Motion and the Reduce Transparency guard) passed in R4.
  - iPhone: `iphone-a11y` passed in R4.
  - VoiceOver, Dynamic Type, Reduce Motion and Increase Contrast on a device are owner checks (item 12).
- **§12.2 regression checklist:** every named test file exists:
  - web unit, from `design-tokens` to `social-privacy-guards`, plus D's `marketing-*`, `image-metadata`, `og-image`, `blizzy-removed` and `admin-overview-labels`;
  - every iPhone test named there, including `fingerprint-inputs`;
  - every integration suite named there, including `isolation/profile.int`, `mobile-account-settings.int`, `friend-showcase.int`, `visibility.int` and `profile-visibility-migration.int`;
  - the four visual specs.
- **One count differs:** §12.2 says A5 has "`help-*` (web, 20 suites)". There are **16** `help-*.test.*` files under `apps/web/tests/unit`. All ran in R4.

### 12. Remaining device-only acceptance steps (unverified until the owner runs them)

- **D:**
  - The landing on a real iPhone (Safari) and a desktop browser, light and dark (runbook §2 items 1 to 4).
  - The OG file on the staging preview (§2 item 6).
  - The admin labels (§2 item 7).
  - Optionally, the username refusal (§2 item 9).
  - The OG unfurl at Production (§4 step 9).
- **A1:** Geist and the tokens on a device in both appearances, and Reduce Transparency solid glass.
- **A2:** five tabs on iPhone and phone web; the rail at 768; back and deep links on a device.
- **A3:** the inline editor, steppers, swipe, haptics and the keyboard on a device (A3 runbook).
- **A3b:**
  - A3b runbook §2.
  - **Before release:** runbook §3 step 2, how installed builds 1.0.0 (3) to (5) show a planned workout with an added exercise. G11 below makes this check more important: a failure can't be answered with the minimum version (OQ-D-9).
- **A4b:** building and editing a block on a device.
- **A4:** History, Plan, Goals, Settings and cards on a device.
- **A5:** the Help sheet over a workout, the tours, and the 2.0 invitation, once.
- **A6:** VoiceOver, Dynamic Type, Reduce Motion and Increase Contrast on a device, and a keyboard pass on desktop browsers.
- **B:** profile and friends with two accounts on a device and in a browser (B Closeout list).
- **C:** C runbook §2 with two accounts and every category, plus the C Closeout's iPhone PR 3 and PR 4 checks.
- **Mobile API compatibility (G11):** the code comparison is below. Its device follow-up is the A3b check above.

**G11, the mobile API compatibility check** (§14, RD-D-62). This is a code comparison, not a device run.

- **What each build runs:**

  | Build | Embedded JavaScript | Runtime | Production update | Status |
  |---|---|---|---|---|
  | 1.0.0 (1) | `ee38aa4` | `920ec3f2` | `3a091d71` (from `dccf057`); after it applies, the build runs `dccf057` | No record shows it expired |
  | 1.0.0 (2) | `b23beaa` | `920ec3f2` | `3a091d71` (from `dccf057`); after it applies, the build runs `dccf057` | |
  | 1.0.0 (3) | `c2f3eb6` | `920ec3f2` | Same update, so it runs `dccf057` | |
  | 1.0.0 (4) | `2f48887` | `ce409536` | None | |
  | 1.0.0 (5) | `e617f30` | `bf0aa15a` | None | Uploaded; available once the owner's App Store Connect steps and #460 are done |

  Sources: the release records in `docs/releases/`.
- **Method:**
  - `git diff e617f30..1fc57a7b` over `apps/web/src/app/api/mobile`, `apps/web/src/lib/api/mobile`, `packages/shared/src/contracts`, `packages/shared/src/enums.ts`, and the logging and profile writers behind the changed endpoints. `main` `e617f30` is the API every installed build was checked against at its own release.
  - Then `git grep` of each source's `apps/mobile/src` at `ee38aa4`, `b23beaa`, `dccf057`, `c2f3eb6`, `2f48887` and `e617f30`, for each new path, method and field.
- **(a) Fields:**
  - No route was removed.
  - No contract field was removed, renamed or retyped. Of the seven deleted lines, four are comments, two are `import type` lines rewritten with more names, and one is `TourStateDto`, which became a multi-line object with the same `autoStart` and an optional `overload2Invitation`.
  - Every other change is an optional field or a new type:
    - `recent`, `spotlight`, `plannedSets`, `setsDone`, `lastTrained`, `equipmentType`, `added`, `newBestSet`, `planned`, `openEnded`;
    - `rowFacts`, `workingSetCount`, `plannedSetCount`;
    - `blockName`, `deloadWeeks`, `nextDeload`.
  - `exerciseHistoryHref` moved to `/history/exercises/{id}` (A4 §6.5). No build reads `historyHref`: zero matches at all six commits.
- **(b) Enums:**
  - The one new enum, `ProfileVisibility` (`only_me`, `friends`), appears only in the new `/me/visibility` endpoints.
  - `LoggedExerciseCall` (with `hold_flat`) is only in the new `/history/exercises`.
  - `AchievementDto` is only in the new `/me/profile-summary`.
  - No value was added to a union in an existing response.
- **(c) Requests:**
  - **One tightening:** `PUT /me/profile` refuses a username *change* to a reserved name. B RD-B-93 added `find` and `blocked`; D RD-D-52 and RD-D-75 added every name `isReservedUsername` reserves. The refusal uses the shipped `validation_error` with a `username` detail. Every build maps it to the field (`fieldErrorsFrom` in `account/ProfileScreen.tsx` at `ee38aa4`, `b23beaa`, `c2f3eb6`, `dccf057`, `2f48887` and `e617f30`).
  - **Everything else widens what is accepted:**
    - add-exercise and its candidates now answer a planned workout (A3b);
    - Edit workout accepts adds on a planned workout;
    - a resumed or gym-changed planned workout stores its gym on the workout row, with the same request and the same answer.
  - `PATCH /me/social` still ignores unknown keys (C §9.3).
- **(d) New endpoints:** builds (1) to (5) call none of these:
  - `GET /history/exercises`
  - `GET /me/profile-summary`
  - `GET /me/showcase`
  - `GET /me/visibility` and `PUT /me/visibility/{category}`
  - `GET /people/{username}/showcase`
  - `POST /mesocycles`
  - `PUT /mesocycles/{id}/details`
  - planned cardio `POST`, `PUT` and `DELETE`
  - sessions `POST`, `PATCH` and `DELETE`
  - session `PUT …/day` and `POST …/duplicate`
  - planned exercise `POST`, `PATCH`, `DELETE`, `PUT …/exercise` and `PUT …/order`

  The paths the builds do use under those prefixes are unchanged: `GET /mesocycles`, `GET /mesocycles/{id}/sessions/{id}` and `GET /people/{username}`, the shipped block `POST /mesocycles/{id}/duplicate`, and the shipped schedule, missed-day and cardio writes under `/mesocycles/{id}/…`.
- **What an old build can observe:**
  1. **A3b's added exercise in a planned workout.** The card has `openEnded: true` and `added: true`. The embedded bundles of build (1) (`ee38aa4`) and build (2) (`b23beaa`) have no `openEnded` handling (0 references) and would show a made-up 1–N target (A3b RD-A3b-8). `dccf057`, `c2f3eb6`, `2f48887` and `e617f30` render open-ended cards (13 references), but they predate A3, so how they show one in a *planned* workout is the A3b device check.
  2. **C RD-C-22's blocked answer** on `GET /people/{username}`. Every build with Friends (`dccf057` onward) already handles that shape.
  3. **More release notes** if notes are published. They are held per RD-D-61.
- **Finding: the minimum-version raise to 1.0.0 (3) can't be expressed** (RD-D-116):
  - Every build sends `X-Overload-App-Version: 1.0.0`. `APP_VERSION` is `expoConfig.version`, which is `PRODUCTION_VERSION = "1.0.0"` in `app.config.ts` at all six commits and on staging.
  - The build number is display-only, and the gate compares MAJOR.MINOR.PATCH.
  - So `MOBILE_MIN_APP_VERSION=1.0.0` changes nothing, and any higher value sends every installed build, (1) to (5), to the update screen.
  - As written, A3b runbook §3 step 1, spec §13 step 7 and runbook §4 step 5 cannot keep builds (1) and (2) out.
  - A3b runbook §3 step 2's fallback ("raise the minimum version past it") is impossible too. If the device check of builds (3) to (5) fails, the only levers are expiring those builds once the 2.0 build is available to testers, or holding A3b.
  - **The exposure is narrow:** builds (1) and (2) run `dccf057`, which renders open-ended cards, once update `3a091d71` has applied. Only a build (1) or (2) still running its embedded bundle is affected.
  - The owner decides OQ-D-9.
- **Result:** fields, enums, requests and new endpoints are compatible with builds (1) to (5). Two things remain open: the version-gate finding (OQ-D-9) and the A3b device check for builds (3) to (5). The release PR records the final check again (G11).

### 13. Unresolved risks and follow-ups

- **A4c (G2, OQ-D-4):** `CLAUDE.md` requires it before 2.0 reaches Production. It is not built and `9y` does not exist. Either it is built, or the owner waives it in writing.
- **G11 version gate (OQ-D-9, RD-D-116):** expire builds 1.0.0 (1) and (2) in TestFlight, or accept the residual in writing. Give the 2.0 TestFlight build a new marketing version (for example 1.1.0) so later minimum raises can target it. If the A3b device check of (3) to (5) fails, expire them once the 2.0 build is available, or hold A3b.
- **R8 and the free-Pro period (RD-D-115):** R8 is "Not passed: 11 failures, explained by RD-D-115".
  - The `public-pages` pricing and landing baselines differ on the staging branch deployment while OVE-266's free-Pro period is on there. Follow-up: make those visual tests independent of the deployment's state. Either mask every block that depends on the free-Pro period (trial steps, the Free card line, the FAQ answers) at a fixed height, or render them from a pinned state in the visual run.
  - Production's own free-Pro switch changes these pages the same way.
- **The `/login` and `/signup` social image (predates D):** they emit `og:image` and `twitter:image` as `http://localhost:3000/…`. The root layout's `metadataBase` falls back to localhost, and `NEXT_PUBLIC_SITE_URL` is unset in every Vercel environment. The fix is either the owner setting `NEXT_PUBLIC_SITE_URL`, or a follow-up that makes the layout fall back to the canonical origin. §9.6 keeps the layout unchanged, so it is not in D.
- **Accepted from PR 3:**
  - The `spotlight` shot opens on the Wing-It card above the Spotlight, not the workout card.
  - The hero reads "Upper A is still open", because the demo workout stays in progress (RD-D-107, RD-D-114). A recapture on a fresh day needs new demo handles (§9.1 "Taken handles").
- **Timing channels (G7, C RD-C-39):** the owner must accept them in writing.
- **`account.db` relation traversal (C security review 1, S1):** `scopeArgs` scopes only the top-level `where`. No shipped query traverses to another account's rows, and `OwnerReadScope` refuses it. The scoped client itself should refuse it: a separate ticket and review.
- **The 27B-era Production `/privacy` text (G5, RD-D-72):** inaccurate since 2026-11-29. Correct it in a separately approved release. C's wording goes live with 2.0 once you approve it (G5).
- **#460 and build 1.0.0 (5) (G13, RD-D-60, RD-D-70):** #460 is still open (draft). Release step 1 depends on it. If build (5) reaches testers before the 2.0 build, "the next TestFlight build" in the Help & guides note's interim words would be (5), which has no Help; re-word the note or hold it in that case.
- **App Store privacy answers (G6):** review App Store Connect's privacy label before release, because friends may see opt-in training information (C).
- **Demo handles (G12, RD-D-53):** before the release and again after release A deploys, a read-only Production count must show no profile holds `overload_demo_sam` or `overload_demo_jordan`.
- **iPhone asset metadata (OQ-D-7):** `apps/mobile/assets/icon.png` and `splash-icon.png` carry EXIF and XMP. Strip them in a staging PR before the 2.0 TestFlight build. They are native inputs, so the change never ships by OTA.
- **Installed-build words (G4, C RD-C-57):** re-run the `git grep` against each installed runtime's commit before release.
- **The 2.0 invitation between releases A and B (RD-A5-39):** a tour finished on an old build spends the web's invitation. This is accepted.
- **Open owner decisions (G8, G9):**
  - axe in CI (A6), and the set-editor underline token (A6);
  - `find` and `blocked` usernames on dev and Production (B);
  - star or favorite (B);
  - the B and C copy, and B RD-B-131's Block word;
  - OQ-D-1 to OQ-D-7, plus OQ-D-9;
  - A4b Open Question 1: whether length and deload cadence lock on an active block (default: parity, editable);
  - A5: RD-A5-22 (a shared help link points at Production and 404s on staging until 2.0 is promoted), RD-A5-20 (A4c owns the units article; A4c's docs need the upstream amendment), RD-A5-137 (21l must invalidate `me` after `markTourOffered` before the automatic tour is turned on);
  - A6: its upstream amendments (`phase-3-architecture.md` §9, the A1 contract §8.2 and §2.4, the 21g, 21i and 21j specs), the App Store review-risk words shipped since 21j (for the store billing pitch), and RD-A6-125 (the published `2026-11-04-public-changelog` note corrected in place). PR 4's reworded note passes the iPhone purchase guard that RD-A6-125's catalog test applies (R4).
- **Every slice spec's owner notes still stand.** This list gathers the open items; it does not replace the notes in the A1 to C specs and runbooks.
- **Upstream amendments** (runs don't edit `docs/planning/`):
  - `docs/planning/pitch-roadmap.md`: the Overload 2.0 rows, including D (README RD-1).
  - `docs/planning/prd.md`: the landing's description (the iPhone beta and the privacy line), plus C's showcase and `ProfileVisibility` in the PRD and `architecture.md`.
  - `phase-3-architecture.md` §7.1, §7.2 and §12 question 8 (C).
  - B's: `phase-3-architecture.md` §7.2 (RD-B-14's words), `overload-design-system` social rules 1 and 5, 27B RD-44 (replaced by RD-B-16), and the optional `CLAUDE.md` product-boundaries line.
  - `CLAUDE.md`'s status paragraph at release. It should say that 2.0 is released and that slices 21a to 21l and 2.0 are on Production, and drop "being built on staging only".

Production promotion is not authorized; see runbook §3.

## Future considerations

- A public TestFlight link or store listing changes C22 and the platforms section together.
- When A4c ships and is released, the landing may mention units, with a ledger row.
- If Public profiles are ever approved (C RD-C-11 says no), C13 and C14 change with them.
- A terms page joins the footer when one is written.
