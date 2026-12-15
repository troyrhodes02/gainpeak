# Overload 2.0 · D — Landing & Integration (pitch)

The owner's brief ([../program-brief.md](../program-brief.md) §10 "Landing-page refresh and legacy-copy cleanup", §11 Phase D "Marketing refresh, screenshots, regression checks and cross-platform acceptance preparation", §12 release restrictions, and §13 "Final deliverables" with "Stop before Production promotion") is the pitch. This page expands it from the brief, the binding decisions in [../README.md](../README.md) (OD-1, OD-11, OD-12, OD-14, OD-15, OD-16; RD-1 to RD-10) and the approved [phase-3-architecture.md](../phase-3-architecture.md) (§9 Free and Pro, §11 landing brief with the CODE BLIZZY leftovers, §12 question 11 and 12, §13 coordinated release). Nothing else.

**Folder:** `docs/pitches/overload-2-0/o2-d-landing-integration/`. **Linear:** milestone "Overload 2.0 — D Landing & Integration" (id `32e35df8-2205-4bb1-b3de-d899b20c44a3`). The workspace is at its free-plan issue limit, so there is no issue; the milestone description tracks progress and commits cite "(O2-D)". **Client scope:** web (the public pages and the admin area), with two small exceptions. One shared Help sentence (`iphone-and-web`) reaches the iPhone app by a staging OTA (spec RD-D-50). One server rule changes: a username change to a name that signup reserves is refused (spec RD-D-52). The iPhone app gets no native change and no build; otherwise it is only photographed. **Capability:** none: public pages are for everyone, and the admin area is the owner's. **Migration:** none. **Production:** not authorized. **Billing:** no change.

## 1. Problem

Overload 2.0 (A1 to C) is done on staging. The public face of the product and the last legacy campaign copy were left for this phase:

- **The landing page describes the old product in the old look.**
  - Its screenshots were captured on 2026-11-04 from the pre-2.0 web UI.
  - Its Today panel and call card are drawn mock-ups, and its trend chart plots invented data, where the brief prefers real captures.
  - It says Overload "won't … show your training to anyone", which stopped being exact when sharing (Pitch 27), progress cards (Pitch 28) and the Phase C showcase arrived.
  - It never mentions the iPhone app, which has been in a private TestFlight beta since 2026-11-26.
  - Its Free list omits shipped Free features (Wing-It, the history calendar, friends and sharing, the plan library, progress cards, workout corrections, schedule changes).
  - It has no Help links, although `/help` is the Help & Learning Center (A5).
- **The social preview** is a static 1536 × 1024 wordmark with a glow, at a non-standard size, in a design OD-15 retired.
- **The changelog** still says "Overload is almost here … getting ready for its public launch", while signup has been open to everyone since MVP 4.
- **CODE BLIZZY leftovers** (architecture §11): the admin overview still labels a tile "Signed up via /blizzy", the billing config comment says the code "is promoted only on the creator's /blizzy page" (the page was retired in OVE-118), and the pipeline guide states a 50% discount where the code and Stripe give 25% for three months.
- **No one has run the whole of 2.0 together.** Each slice passed its own checks and left owner device checks behind. The program needs one regression pass across A1 to C on both clients, one list of what only the owner can check on a device, and the final report the brief asks for (§13), with the coordinated Production release written down and **not** started.

## 2. Appetite

One phase, four reviewable pull requests into `staging`, each with its own tests and an independent review:

1. **BLIZZY clean-up:** neutral admin labels, stale comments, the pipeline-guide correction, and guard tests that keep public surfaces free of the code while the enum, data and discount stay. Also one username rule: a change to a name signup reserves is refused, so the demo handles can never belong to a real account (spec RD-D-52).
2. **Landing redesign and copy:** the Layered landing at every width, honest claims with a claim ledger, the iPhone beta wording, Help links, the Free and Pro lists from the shared capability lines, the public header and footer, the changelog's empty state.
3. **Screenshots, OG image and baselines:** reproducible captures of a seeded `overload-dev` demo account from the Vercel preview (every phone frame a web capture unless the owner supplies iPhone ones; no Metro or simulator), images with no metadata, the new social image, and Playwright baselines regenerated from the Vercel preview.
4. **Regression and acceptance:** the full automated run, the owner device checklist, the brief §13 report as the spec's Closeout (and PR 4's description), and the README status.

If it grows, cut first:

- owner-supplied iPhone captures (the web phone capture stands in, captioned honestly; spec RD-D-24, RD-D-59);
- the second demo account that gives the profile a friend (the profile shows 0 friends);
- the 768 px tablet arrangement of the screenshot pair (it falls back to the phone stack).

Cut none of these:

- every claim on the landing is true on staging, and each claim that depends on the 2.0 release is marked in the ledger;
- the iPhone is described as a private TestFlight beta, never as an App Store app;
- no real account appears in any image;
- BLIZZY enum values, campaign data and the valid Stripe discount stay unchanged;
- Production stays untouched.

## 3. Solution, at a high level

- **A product-led landing in the Layered language.** Charcoal layered surfaces in dark, white cards on a cool grey canvas in light, Geist, solid blue actions with no glow. The page follows architecture §11's eleven sections: hero, Today in one look, the call, the log, per-gym weights, training with friends, Help built in, the boundary, plans, platforms, closing call to action. Real captures replace the drawn mock-ups and the stock photography.
- **Words that stay true.** Every sentence lives in `lib/marketing/copy.ts`, and the claim ledger in the spec maps each one to the feature that makes it true, its Production status today, and the slice that must ship with it.
- **The iPhone, honestly.** "On the web, and in a private iPhone beta." The app is in a private TestFlight beta for invited testers; it is not on the App Store, and nothing on the page offers to install it.
- **Privacy, as Phase C left it.** "Your training stays private. You choose what friends see."
- **Free and Pro from one source.** The Free list and the Pro lines come from `packages/shared/src/billing/features.ts`, keyed by capability. Prices and availability come from the shipped billing display and the server's billing state, never from new words.
- **Screens from a demo account, never a person.** A dedicated, seeded `overload-dev` account with a fictional name, captured by a script that refuses Production.
- **One acceptance pack.** The regression checklist, the device-only list and the final report, with the coordinated release steps and every gate the owner still holds.

## 4. Boundaries

- **Almost no new product behaviour.** D changes public pages, admin labels, images, tests and docs, plus two small things:
  - one server rule in PR 1: `updateProfile` refuses a username change to a name signup reserves (spec RD-D-52, §8.9). It goes through the shipped server action and `PUT /me/profile`, which already return a field error;
  - one shared Help sentence in PR 2, carried to the iPhone by a staging OTA (spec RD-D-50, §8.8).

  No new server action, no new endpoint, no schema change and no migration.
- **No billing change** (OD-11): Stripe, prices, the trial, the free-Pro period and the billing kill switch are untouched. The landing reads the shipped display and states.
- **No App Store claim, no install button.** "Get the iPhone beta" stays out until the owner decides public TestFlight wording and link (architecture §12 question 12 is answered here for the words only; spec RD-D-12).
- **No unshipped feature advertised.** Not plan import (off in Production), not lb/kg (A4c is not built), not Android, not profile photos, not Public profiles.
- **No terms page** (none exists; legal pages need their own decision).
- **No in-app guidance change** beyond one Help sentence (`iphone-and-web`, spec RD-D-50): no tour step, no What's New entry (spec RD-D-39).
- **The iPhone app gets no native change and no build.** Its only change is the shared Help sentence, delivered by a staging OTA.
- **Production promotion is not started.** The runbook documents it for a later, separately approved release.

## 5. Rabbit holes

- **Animated or video media.** None. Every image is a still; the page's motion is a quiet reveal that Reduce Motion removes.
- **A device bezel drawn to look like Apple hardware.** No: a token-styled rounded frame, so no trademark artwork is reproduced.
- **iPhone screenshots** from a simulator or device: a run doesn't take them. Every phone frame is the web phone capture with an honest caption; real iPhone captures are an optional owner step.
- **`next/og` rendering at request time:** not needed; the shipped static file convention stays (spec RD-D-20).
- **Rewriting historical pitch docs** that mention BLIZZY: they are records and stay as written.

## 6. No-gos

- A real lifter's data, name, username or email in any image or caption.
- A countdown, scarcity line, testimonial, rating, user count, or "join thousands".
- Prices on anything the iPhone renders (the landing is web-only; nothing here is fetched by the app).
- Renaming or dropping the `blizzy` enum value, migration `9k`, `profiles.signup_campaign`, `PromoRedemption` rows or the Stripe promotion code.
- Merging into `main`, a Production deploy, a Production OTA, a TestFlight build or any Production data change.

## 7. Definition of done

- The four PRs are merged into `staging` after their checks and independent reviews.
- The landing, pricing and changelog render in Layered at 390, 768, 1024 and 1440 px in light and dark, with committed baselines regenerated from the Vercel preview.
- Every landing claim is in the ledger with its source and release dependency, and the marketing-truth tests pass.
- No public surface names BLIZZY; the admin labels are neutral; the enum, data and discount are unchanged and still tested.
- The screenshots and the OG image come from the demo account through the committed capture script, with provenance in the manifest.
- The spec's Closeout (and PR 4's description) holds the brief §13 report; the runbook holds the coordinated release steps and gates; the README's D row is updated.
