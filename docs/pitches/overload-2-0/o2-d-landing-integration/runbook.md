# Overload 2.0 · D — Landing & Integration (runbook)

What the owner does outside the codebase. **Production is not authorized for Overload 2.0.** Sections 3 and 4 document the coordinated release for a future, separately approved decision; no run executes them. The evidence for the program (the brief's §13 report) is `acceptance.md`, written in PR 4 (spec RD-D-40).

## 1. Staging (done by the runs, listed for your record)

- **PR 1 (BLIZZY clean-up):** admin labels and comments only. No data, enum, migration or Stripe change. Nothing to do.
- **PR 2 (landing):** the new landing, header, Free list and changelog words on the staging preview. The landing shows labelled pending frames until PR 3.
- **PR 3 (screenshots and OG image):**
  - The run creates two demo accounts on `overload-dev` on the capture day: `o2-d-demo@example.com` ("Sam Rivera", `sam_lifts`) and `o2-d-demo-friend@example.com` ("Jordan Lee", `jordan_lee`). Passwords are in `~/.overload-dev/accounts/`. They are disposable and never used for anything else.
  - Web captures come from PR 3's Vercel preview (staging, `overload-dev`). iPhone captures come from the simulator on the staging development build where a deep link reaches the screen; the others use the web phone capture (spec §9.4).
- **PR 4 (regression and acceptance):** the full automated run on the final `staging` head, `acceptance.md`, the README status.

No staging OTA, development build or migration is part of D.

## 2. Your staging checks (unverified until you run them)

Use the staging preview URL, signed out, in a private window.

1. **The landing on a real phone** (Safari, iPhone), light and dark (Settings → Display):
   - sections in order: hero, Today, The call, The log, Per gym, Friends, Help, The boundary, Plans, Where it runs, Get started;
   - the header shows the logo, Sign in and Create an account, with no menu button;
   - every Help link opens the right article;
   - no horizontal scrolling; buttons are easy to tap.
2. **The landing on a desktop browser** at a wide and a narrow window, light and dark: the screenshot pair, the Free and Pro cards, "See pricing".
3. **Words:** read every sentence against [design.md](design.md) §5 and the claim ledger (spec §7). Approve them or mark changes on PR 2 (OQ-D-5).
4. **Screenshots:** check each image for anything personal (only Sam Rivera and Jordan Lee may appear) and that each shows the screen its section describes.
5. **iPhone captures (optional):** to replace a web phone capture with a real iPhone one, on the staging dev build signed in as `o2-d-demo@example.com`, take the screenshot (side button + volume up) in light and dark, and hand the files to a run (it resizes them and updates the manifest). Without this, the page still says nothing it can't show.
6. **Social image:** open `/opengraph-image.png` on the staging preview. (Link-preview tools can't reach a protected preview; the image is checked directly.)
7. **Admin:** `/admin` overview tile reads "Creator campaign signups"; `/admin/billing` shows "Promotion code" with BLIZZY's terms and redemption count.
8. **Device checks still pending from earlier slices** (listed in spec §12.2 and in `acceptance.md` §12): A3, A3b (runbook §2), A4b, A4, A5, A6, B, C (runbook §2).

## 3. Production gates (future, separate owner approval)

Every gate must be settled before the coordinated release starts.

| # | Gate | Where it is decided |
|---|---|---|
| G1 | **You approve Overload 2.0 for Production**, in writing. Passing staging tests is not approval. | Brief §12 |
| G2 | **A4c (lb/kg).** `CLAUDE.md` requires A4b and A4c before 2.0's Production promotion. A4c is not built (draft spec, no `9y`). Either it is built, reviewed and staging-tested first, or you waive the requirement in writing (OQ-D-4). | spec RD-D-42 |
| G3 | **Every slice's device and browser checks pass** (§2 item 8, and D's own §2). | Each slice's runbook or spec closeout |
| G4 | **Words in installed iPhone builds** (C runbook §3 item 1): re-run the `git grep` against the commits builds 1.0.0 (3) to (5) were built from. | C runbook §3 |
| G5 | **Privacy policy:** approve C's wording on staging's `/privacy`. Separately, Production's `/privacy` has been inaccurate since 27B; fix that part now, without waiting for 2.0. | C runbook §3 item 2 |
| G6 | **App Store privacy answers** reviewed in App Store Connect (friends may see opt-in training information). | C runbook §3 item 3 |
| G7 | **Residual timing channels** (C RD-C-39) accepted in writing, or a change requested. | C runbook §3 item 6 |
| G8 | **Open owner decisions** from earlier slices: axe in CI (A6), the set-editor underline token (A6), `find` and `blocked` usernames on dev and Production (B), star or favorite (B), the B and C copy. | Each spec's Open Questions |
| G9 | **D's own decisions:** OQ-D-1 to OQ-D-6 (§5). | spec |
| G10 | **The migration plan:** `9x`, then `9y` if A4c ships, then `9z`, with a backup immediately before (§4 step 5). | A3b runbook §3; C runbook §4 |

## 4. The coordinated release (future; your steps, in this order)

Follow `docs/pipeline/production-promotion-prompt.md` and CLAUDE.md "Production promotion". A run may prepare the release PR only after G1; it never merges it.

1. **Release branch** from the latest `main`. Bring over the approved Overload 2.0 commits (0, A1 to C, D, and A4c if approved) and their fixes. Verify the diff against `staging` and that nothing unapproved comes with it. Staging's two provisional notes `2026-12-06-card-video-trim` and `2026-12-06-workout-corrections` are already released on `main` as `2026-12-07-*`; take `main`'s version of `entries.ts` for them.
2. **Migrations in the branch:** `prisma/migrations/` holds `9x_planned_added_exercises`, `9y_weight_units` (only if A4c ships) and `9z_profile_visibility`, and nothing unapproved between them. If an approved migration can't ship without an unapproved one, stop (CLAUDE.md).
   - **Order caveat:** Prisma applies pending migrations in name order. If A4c ships later, `9z` goes now without `9y`, and `9y` is applied after it in a later release (`migrate deploy` applies an unapplied earlier-named migration; C proved this on `overload-dev`).
3. **Re-date the release notes** to the release day, each id with its date (spec RD-D-44): `2026-12-08-add-exercise-any-workout`, `2026-12-09-iphone-plan-builder-spotlight`, `2026-12-09-every-lift-in-history`, `2026-12-09-help-and-guides` (and `OVERLOAD_2_NOTE_ID` in `packages/shared/src/help/invitation.ts`: this date is the 2.0 invitation's cutover), `2026-12-10-clearer-free-and-pro`, `2026-12-14-your-profile-and-friends`, `2026-12-15-choose-what-friends-see`. Keep the list newest first. If OQ-D-2 is yes, add the public entry (§5).
4. **App config:** set the minimum supported app version to 1.0.0 (3) or later (A3b runbook §3 step 1), and check how the installed builds show a planned workout with an added exercise (step 2 there).
5. **Backup, then migrate** (your machine, your Production `DIRECT_URL`):
   - take a backup immediately before and note its time;
   - `DIRECT_URL="<overload-prod migration connection>" npx prisma migrate deploy`;
   - `npx prisma migrate status` reports nothing pending or failed;
   - verify with A3b runbook §3 step 5 and C runbook §4 step 4 (read-only SQL).
6. **Merge and deploy** the release PR (never before step 5: the code selects the new columns). Check the Production deployment is Ready.
7. **Smoke test** with two Production accounts you own: Today, a workout with an added exercise, History, Help, You, a friend's profile with nothing shown, Settings → Profile & privacy (C runbook §2 steps 1, 2 and 8).
8. **The landing on Production:** open `/` signed out. Every claim in spec §7 must now be true. If any slice was held back, apply its fallback from `CLAIM_LEDGER` before this deploy (spec §7, "If the release is partial").
9. **Privacy policy** goes live with the release (staging's wording, approved at G5). Confirm `https://www.overloadtraining.app/privacy` shows it.
10. **iPhone:** the 2.0 UI needs a **new TestFlight build** (spec RD-D-43): from the release commit on `main`, `npx eas-cli build --platform ios --profile production` in `apps/mobile`, then submit (the non-interactive recipe in the 21l and 1.0.0 (3) records). In App Store Connect: processing, add it to "iOS Overload Beta", Beta App Review. Builds 1.0.0 (3) to (5) keep their own screens.
11. **Production OTA:** only after the new build is live, and only for its runtime (`npm run mobile:update:production`, a human step). Never publish a 2.0 bundle to an older runtime.
12. **What's New for the iPhone:** the re-dated notes reach the app through `GET /release-notes`; check they read correctly on the new build.
13. **Sync `main` into `staging`** without overwriting unfinished work, and record the release in `docs/releases/`.

**Rollback:** redeploy the previous web build. `9x` is additive and stays (A3b runbook §3 "Rollback"). `9z` can be dropped only after the web code that reads it is rolled back, with C runbook §4's SQL; lifters' visibility choices are lost, training data is untouched. The previous TestFlight builds stay installable.

## 5. Owner decisions and notes

**Decided on your behalf** (spec Resolved Decisions; override any in review):

- The landing words (design §5), the eleven sections, no price on the landing, no photos, no menu button on phones.
- iPhone wording: a private TestFlight beta for invited testers, not on the App Store; no install button.
- Privacy line: "Your training stays private. You choose what friends see."
- Admin labels neutral; BLIZZY enum, data, discount and the in-app reminder for campaign accounts kept.
- Screenshots from two demo accounts on `overload-dev`; WebP; the OG image as a static 1200 × 630 file.
- The final report lives in `acceptance.md`.

**Your open decisions** (each has a default, so nothing waits on them):

- **OQ-D-1:** delete the six unused landing photos (about 14 MB)? Default: keep.
- **OQ-D-2:** publish a public 2.0 changelog entry on release day? Default: no. Draft, if yes (id and date set to the release day):
  > **Overload 2.0** — A new look on the web and iPhone, with five tabs everywhere: Today, History, Plan, Goals and You. Today shows your block and the workout that's up, you log each set inside the exercise card, and Help & guides answers questions in your own words. You can also choose, one item at a time, what friends see.
- **OQ-D-3:** a public TestFlight link and a "Get the iPhone beta" button? Default: no.
- **OQ-D-4:** build A4c before the release, or waive it in writing (G2).
- **OQ-D-5:** approve or edit the landing words.
- **OQ-D-6:** keep the in-app BLIZZY reminder for campaign accounts (default) or remove it.

**Upstream amendments** (runs don't edit `docs/planning/`):

- `docs/planning/pitch-roadmap.md`: include the Overload 2.0 rows (README RD-1), with D.
- `docs/planning/prd.md`: the public landing's description may mention the iPhone beta and the privacy line.
- `CLAUDE.md`: no change for D; its Overload 2.0 status sentence changes at release.
