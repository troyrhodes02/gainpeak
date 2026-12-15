# Overload 2.0 · D — Landing & Integration (runbook)

What the owner does outside the codebase. **Production is not authorized for Overload 2.0.** Sections 3 and 4 document the coordinated release for a future, separately approved decision; no run executes them. The evidence for the program (the brief's §13 report) is the spec's Closeout, written by PR 4 and copied into its description (spec RD-D-40).

## 1. Staging (done by the runs, listed for your record)

- **PR 1 (BLIZZY clean-up and usernames):** admin labels and comments, plus one server rule: a username *change* to a name signup reserves (anything starting with `admin` or `overload`) is refused, and an account that already holds one keeps it (spec §8.9). No data, enum, migration or Stripe change. Nothing to do.
- **PR 2 (landing):** the new landing, header, Free list and changelog words on the staging preview, and one Help sentence (`iphone-and-web`: "Your Free or Pro plan and billing are managed on the Overload website."). The iPhone staging app shows that sentence after a staging OTA (the PR says whether it published one). The landing shows labelled pending frames until PR 3.
- **PR 3 (screenshots and OG image):**
  - The run creates two demo accounts on `overload-dev` on the capture day with the development tool: `o2-d-demo@example.com` (Sam Rivera, `overload_demo_sam`) and `o2-d-demo-friend@example.com` (Jordan Lee, `overload_demo_jordan`). The handles start with `overload`, which no real account can take. The run sets their names in Settings before any capture, because the tool names every account "Staging Tester". Passwords are in `~/.overload-dev/accounts/`. The accounts are disposable and never used for anything else.
  - All captures come from PR 3's Vercel preview (staging, `overload-dev`), including every phone frame. The run does not use Metro, a simulator or a device (spec §9.4).
  - PR 3 also removes the C2PA (`caBX`) metadata chunk from the shipped web PNGs without changing a pixel (spec §9.7).
- **PR 4 (regression and closeout):** the full automated run on the final `staging` head, the Closeout in the spec and PR 4's description, the README status, stale slice status lines (A4), and the Help & guides note's interim words with their test (spec RD-D-61).

No development build or migration is part of D. The only staging OTA is PR 2's, for the Help sentence.

## 2. Your staging checks (unverified until you run them)

Use the staging preview URL, signed out, in a private window.

1. **The landing on a real phone** (Safari, iPhone), light and dark (Settings → Display):
   - sections in order: hero, Today, The call, The log, Per gym, Friends, Help, The boundary, Plans, Where it runs, Get started;
   - the header shows the logo, Sign in and Create account, with no menu button;
   - every Help link opens the right article;
   - no horizontal scrolling; buttons are easy to tap.
2. **The landing on a desktop browser** at a wide and a narrow window, light and dark: the screenshot pair, the Free and Pro cards, "See pricing".
3. **Words:** read every sentence against [design.md](design.md) §5 and the claim ledger (spec §7). Approve them or mark changes on PR 2 (OQ-D-5).
4. **Screenshots:** check each image for anything personal (only Sam Rivera, Jordan Lee and their `overload_demo_…` handles may appear; never "Staging" or "Tester") and that each shows the screen its section describes.
5. **iPhone captures (optional):** every phone frame is a web capture by default, captioned without "iPhone". To replace one with a real iPhone capture, sign in to the staging dev build as `o2-d-demo@example.com`, take the screenshot (side button + volume up) in light and dark, and hand the files to a run. The run resizes them, strips their metadata, and updates the manifest. Without this step the page still says nothing it can't show.
6. **Social image (the file only):** open `/opengraph-image.png` on the staging preview. Check for the mark and the word "Overload" (no black logo, no glow) and the dark Today capture. Link-preview tools can't reach a protected preview, so **how it unfurls stays unverified until Production** (§4 step 9).
7. **Admin:** `/admin` overview tile reads "Creator campaign signups"; `/admin/billing` shows "Promotion code" with BLIZZY's terms and redemption count.
8. **Device checks still pending from earlier slices** (listed in spec §12.2 and in the spec's Closeout, item 12): A3, A3b (runbook §2), A4b, A4, A5, A6, B, C (runbook §2).
9. **Usernames (optional on staging):** in Settings → Profile on any staging account, try to change the username to `overload_test`. It is refused with "That username isn't available." and nothing else changes.

## 3. Production gates (future, separate owner approval)

Every gate must be settled before the coordinated release starts.

| # | Gate | Where it is decided |
|---|---|---|
| G1 | **You approve Overload 2.0 for Production**, in writing. Passing staging tests is not approval. | Brief §12 |
| G2 | **A4c (lb/kg).** `CLAUDE.md` requires A4b and A4c before 2.0's Production promotion. A4c is not built (draft spec, no `9y`). Either it is built, reviewed and staging-tested first, or you waive the requirement in writing (OQ-D-4). | spec RD-D-42 |
| G3 | **Every slice's device and browser checks pass** (§2 item 8, and D's own §2). | Each slice's runbook or spec closeout |
| G4 | **Words in installed iPhone builds** (C runbook §3 item 1): re-run the `git grep` against the commits builds 1.0.0 (3) to (5) were built from. | C runbook §3 |
| G5 | **Privacy policy:** approve C's wording on staging's `/privacy`. Separately, Production's `/privacy` has been inaccurate since 27B. That part can be corrected before 2.0, **in a separately approved release** (spec RD-D-72); neither D nor this runbook changes Production. | C runbook §3 item 2 |
| G6 | **App Store privacy answers** reviewed in App Store Connect (friends may see opt-in training information). | C runbook §3 item 3 |
| G7 | **Residual timing channels** (C RD-C-39) accepted in writing, or a change requested. | C runbook §3 item 6 |
| G8 | **Open owner decisions** from earlier slices: axe in CI (A6), the set-editor underline token (A6), `find` and `blocked` usernames on dev and Production (B), star or favorite (B), the B and C copy. | Each spec's Open Questions |
| G9 | **D's own decisions:** OQ-D-1 to OQ-D-7 and OQ-D-9 (§5; OQ-D-8 is closed). | spec |
| G10 | **The migration plan:** `9x`, then `9y` if A4c ships, then `9z`, with a backup immediately before (§4 step 6). | A3b runbook §3; C runbook §4 |
| G11 | **Mobile API backward compatibility.** Every endpoint added or changed in A3b, A4b, B and C has been checked against the commits of builds 1.0.0 (1), (2), (3), (4) and (5). The check covers fields, enum values, request shapes and new endpoints, and the result is written in the release PR. A run can prepare this before the release PR; it is a code comparison, not a device test. Any break is fixed additively or covered by the minimum-version raise (§4 step 5). **PR 4's result (spec Closeout item 12):** fields, enums, requests and new endpoints are compatible with builds (1) to (5) (build (1) is `ee38aa4`, on runtime `920ec3f2` with (2) and (3)); the A3b device check for builds (3) to (5) remains; and every build reports 1.0.0, so the minimum cannot be raised to "1.0.0 (3)" (OQ-D-9). Re-check in the release PR. | CLAUDE.md "Production promotion"; spec §14, RD-D-62, RD-D-116 |
| G12 | **Demo handles are not held on Production.** Read-only, in the Production SQL editor: `select count(*) from profiles where username in ('overload_demo_sam','overload_demo_jordan');` must be `0`. Optionally, see how many existing names PR 1's rule now reserves: `select count(*) from profiles where replace(username,'_','') like 'overload%' or replace(username,'_','') like 'admin%';`. Those accounts keep their names. If the first count is not 0, stop: the captures must be retaken with other `overload_demo_…` handles. Run the first query again after release A deploys (§4 step 9). | spec RD-D-53 |
| G13 | **#460 and build 1.0.0 (5).** Know whether build (5) is available to testers and #460 is merged before you cut the release branch, because §4 step 1 depends on it. If build (5) reaches testers before the 2.0 build, the Help & guides note's "It comes to iPhone with the next TestFlight build" would point at (5), which has no Help: re-word or hold that note in release A. | spec RD-D-60, RD-D-70 |

## 4. The coordinated release (future; your steps, in this order)

Follow `docs/pipeline/production-promotion-prompt.md` and CLAUDE.md "Production promotion". A run may prepare the release PR only after G1; it never merges it. The release has two parts, as Pitch 28 (#449, then #450) and Workout Corrections (#458, then #460) did: **release A** is the web, the API and the migrations; **release B** is the held iPhone-facing What's New notes, merged only once the 2.0 TestFlight build is in testers' hands (spec RD-D-61).

**Release A**

1. **Release branch** from the latest `main`. Bring over the approved Overload 2.0 commits (0, A1 to C, D, and A4c if approved) and their fixes. Verify the diff against `staging` and that nothing unapproved comes with it.
   - **`entries.ts` and #460 (spec RD-D-60):**
     - **If #460 has merged:** `main` already holds `2026-12-07-card-video-trim` and `2026-12-07-workout-corrections`. Take `main`'s version of those two and drop staging's provisional `2026-12-06-*` copies.
     - **If #460 is still open:** drop staging's two `2026-12-06-*` entries from the release branch. They belong to #460 and build 1.0.0 (5), not to 2.0.
   - **A slice held back?** Apply its fallbacks from `CLAIM_LEDGER` in the branch (spec §7, "If the release is partial"). If A1, A2, A3, A4 or A6 is held, hold D too.
2. **Migrations in the branch:** `prisma/migrations/` holds `9x_planned_added_exercises`, `9y_weight_units` (only if A4c ships) and `9z_profile_visibility`, and nothing unapproved between them. If an approved migration can't ship without an unapproved one, stop (CLAUDE.md).
   - **Order caveat:** Prisma applies pending migrations in name order. If A4c ships later, `9z` goes now without `9y`, and `9y` is applied after it in a later release. `migrate deploy` applies an unapplied earlier-named migration; C proved this on the embedded test database, not on a live project (C runbook §1 step 3, RD-C-62).
3. **What's New in release A (spec RD-D-61):**
   - remove the six held 2.0 notes from the branch: `2026-12-08-add-exercise-any-workout`, `2026-12-09-iphone-plan-builder-spotlight`, `2026-12-09-every-lift-in-history`, `2026-12-10-clearer-free-and-pro`, `2026-12-14-your-profile-and-friends` and `2026-12-15-choose-what-friends-see`. They return in release B;
   - keep the invitation's cutover note, `2026-12-09-help-and-guides`. Only re-date it: its id and date become release A's day, and `OVERLOAD_2_NOTE_ID` in `packages/shared/src/help/invitation.ts` changes to match, which moves the 2.0 invitation's cutover. Its body already reads "Help & guides is on the web: open ? on You to search in your own words, follow short guides with links into the app, or replay a short tour. It comes to iPhone with the next TestFlight build.", because PR 4 reworded it on staging and updated `help-invitation.test.ts` (spec RD-D-61). Don't change the words here. It stays not significant, so no dialog opens;
   - if OQ-D-2 is yes, add the public entry (§5);
   - keep the list newest first, and run the release-note and `help-invitation` tests.
4. **Mobile API compatibility (G11):** the check's result is in the release PR before you approve it.
5. **App config:** set the minimum supported app version to 1.0.0 (3) or later (A3b runbook §3 step 1), and check how the installed builds show a planned workout with an added exercise (step 2 there).
   - **Note (PR 4, RD-D-116):** every installed build sends `X-Overload-App-Version: 1.0.0`, so the gate can't tell builds (1) and (2) from (3)–(5). `MOBILE_MIN_APP_VERSION=1.0.0` changes nothing; a higher value sends every installed build to the update screen. Settle OQ-D-9 first (default: expire builds 1.0.0 (1) and (2) in TestFlight, and give the 2.0 build a new marketing version).
   - **If the A3b device check of builds (3)–(5) fails,** A3b's "raise the minimum version past it" is impossible for the same reason. The only levers are expiring those builds once the 2.0 build is available to testers, or holding A3b (and applying C8's landing fallback).
6. **Backup, then migrate** (your machine, your Production `DIRECT_URL`):
   - take a backup immediately before and note its time;
   - `DIRECT_URL="<overload-prod migration connection>" npx prisma migrate deploy`;
   - `npx prisma migrate status` reports nothing pending or failed;
   - verify with A3b runbook §3 step 5 and C runbook §4 step 4 (read-only SQL).
7. **Merge and deploy** the release PR (never before step 6: the code selects the new columns). Check the Production deployment is Ready.
8. **Smoke test** with two Production accounts you own: Today, a workout with an added exercise, History, Help, You, a friend's profile with nothing shown, Settings → Profile & privacy (C runbook §2 steps 1, 2 and 8).
9. **The landing on Production:** open `/` signed out. Every claim in spec §7 must now be true. Paste `https://www.overloadtraining.app/` into a message or a link-preview tool and check the social image and its alt text unfurl; this is the first point where that can be verified (spec RD-D-68). **Re-run G12's first query** now that PR 1's username rule is live on Production: it must still be `0`. Until this deploy, a Production account could still rename itself to a demo handle.
10. **Privacy policy** goes live with the release (staging's wording, approved at G5). Confirm `https://www.overloadtraining.app/privacy` shows it.

**The iPhone build**

11. **New TestFlight build** (spec RD-D-43): from the release commit on `main`, run `npx eas-cli build --platform ios --profile production` in `apps/mobile`, then submit it (the non-interactive recipe in the 21l and 1.0.0 (3) records). In App Store Connect: wait for processing, add the build to "iOS Overload Beta", and pass Beta App Review. Builds 1.0.0 (3) to (5) keep their own screens.
12. **Production OTA:** only after the new build is available to testers, and only for its runtime (`npm run mobile:update:production`, a human step). Never publish a 2.0 bundle to an older runtime.

**Release B**

13. **The held notes**, in a separate PR into `main` (as #450 and #460 were), opened as a draft and merged only once the new build is available to testers in "iOS Overload Beta":
    - add the six held notes, re-dated (id and date) to that day;
    - end each one that describes the iPhone with "Testers can update in TestFlight.";
    - correct the Help & guides note in place (same id and date) so it no longer says "It comes to iPhone with the next TestFlight build.". Restore A5's words: "Tap ? on You for Help & guides: search in your own words, short guides with links into the app, and short tours you can replay. In a workout, ? beside a call explains how it was made." Update `help-invitation.test.ts` in the same PR;
    - if #460 was closed unmerged because build (5) never reached testers, add its two notes here, re-dated;
    - after the merge, check What's New on the new build and on the web.
14. **Sync `main` into `staging`** without overwriting unfinished work. Resolve `entries.ts` and `invitation.ts` to `main`'s versions, so the provisional staging ids are dropped. Then record the release in `docs/releases/`.

**Rollback:** redeploy the previous web build. `9x` is additive and stays (A3b runbook §3 "Rollback"). PR 1's rename refusal needs no data rollback (it writes nothing). `9z` can be dropped only after the web code that reads it is rolled back, with C runbook §4's SQL; lifters' visibility choices are lost, training data is untouched. The previous TestFlight builds stay installable.

## 5. Owner decisions and notes

**Decided on your behalf** (spec Resolved Decisions; override any in review):

- The landing words (design §5), the eleven sections, no price on the landing, no photos, no menu button on phones.
- iPhone wording: a private TestFlight beta for invited testers, not on the App Store; no install button.
- Privacy line: "Your training stays private. You choose what friends see."
- Admin labels neutral; BLIZZY enum, data, discount and the in-app reminder for campaign accounts kept.
- Screenshots from two demo accounts on `overload-dev`, with `overload_demo_…` handles no real account can take (a username change now refuses them too), their names set before capture, and every phone frame a web capture unless you supply iPhone ones. 18 WebP files with no metadata. The OG image is a static 1200 × 630 file built from the shipped lockup.
- C9 now says "nothing changes until you save, and nothing is deleted". C24 and the `iphone-and-web` Help article now say "Your Free or Pro plan and billing".
- The landing says only "Pro subscriptions aren't on sale yet." while billing is off.
- The final report is the spec's Closeout (no `acceptance.md`).
- The release is in two parts. What's New for 2.0 is held until the new TestFlight build is in testers' hands. Only the Help & guides note ships with the web, reworded, because the 2.0 invitation depends on it.
- The mobile API compatibility check against builds 1.0.0 (2) to (5) is a release gate (G11).

**Your open decisions** (each has a default, so nothing waits on them):

- **OQ-D-1:** delete the six unused landing photos (about 14 MB)? Default: keep.
- **OQ-D-2:** publish a public 2.0 changelog entry on release day? Default: no. Draft, if yes (id and date set to the release day):
  > **Overload 2.0** — A new look on the web and iPhone, with five tabs everywhere: Today, History, Plan, Goals and You. Today shows your block and the workout that's up, you log each set inside the exercise card, and Help & guides answers questions in your own words. You can also choose, one item at a time, what friends see.
- **OQ-D-3:** a public TestFlight link and a "Get the iPhone beta" button? Default: no.
- **OQ-D-4:** build A4c before the release, or waive it in writing (G2).
- **OQ-D-5:** approve or edit the landing words. Note: the hero body's "then makes the call for every lift" doesn't say the call is Pro; the Plans section and the closing card do (spec OQ-D-5).
- **OQ-D-6:** keep the in-app BLIZZY reminder for campaign accounts (default) or remove it.
- **OQ-D-7:** strip the EXIF and XMP metadata from `apps/mobile/assets/icon.png` and `splash-icon.png` in a small staging PR before the 2.0 TestFlight build? Default: yes, as a follow-up after D. They are native build inputs, so the change ships only in a build, never by OTA.
- **OQ-D-9 (found by PR 4): the minimum-version gate.** Every installed build reports 1.0.0, so "minimum 1.0.0 (3)" can't be set (G11, §4 step 5). Choose: (a) expire builds 1.0.0 (1) and (2) in App Store Connect → TestFlight before release A (no record shows either is already expired); (b) accept in writing that a build (1) or (2) still on its embedded bundle shows an added exercise with a made-up 1–N target; (c) give the 2.0 TestFlight build a new marketing version (for example 1.1.0). Default: (a) and (c). If the A3b device check of builds (3)–(5) fails, the minimum can't help either: expire those builds once the 2.0 build is available to testers, or hold A3b.
- **OQ-D-8 (found by PR 3): closed.** No public page emitted `og:image`. You chose to fix it in PR 3 (spec RD-D-112): every public page now names `/opengraph-image.png` with its alt text. The link-preview check stays unverified until Production (§4).

**Notes:**

- **R8 on staging (PR 4, RD-D-115): Not passed: 11 failures, explained by RD-D-115.** The `public-pages` pricing (8 projects) and landing (390 light, 390 dark, 1024 light) baselines fail on the staging branch deployment because OVE-266's free-Pro period is on there and was off on the PR previews they came from. Follow-up: make those tests independent of the deployment's state (mask every free-Pro-dependent block at a fixed height, or render a pinned state). Production's own switch changes the pages the same way.
- **`/login` and `/signup` social image (predates D):** they emit `og:image` and `twitter:image` as `http://localhost:3000/…`, because `metadataBase` falls back to localhost while `NEXT_PUBLIC_SITE_URL` is unset in every Vercel environment. Set `NEXT_PUBLIC_SITE_URL`, or ask for a follow-up that makes the layout fall back to the canonical origin (§9.6 kept the layout unchanged).
- **Accepted from PR 3:** the `spotlight` shot opens on the Wing-It card above the Spotlight; the hero reads "Upper A is still open" because the demo workout stays in progress, and a recapture on a fresh day needs new demo handles.

- **C2PA metadata:** eight shipped web PNGs carry a C2PA (`caBX`) chunk: five in `public/brand/`, plus `src/app/icon.png`, `apple-icon.png` and `opengraph-image.png`. PR 3 removes it without changing pixels.
- **Usernames:** after PR 1, a username change can't take a name signup reserves. Existing Production holders keep theirs; G12 counts them, before the release and again after release A.
- **The 2.0 invitation between releases A and B:** a lifter who finishes or skips a tour on an old iPhone build after release A uses up the web's 2.0 invitation (RD-A5-39). This is accepted (spec owner notes).
- **The `iphone-and-web` Help article** had the same "Plans and billing" ambiguity as the landing. PR 2 fixes it.

**Upstream amendments** (runs don't edit `docs/planning/`):

- `docs/planning/pitch-roadmap.md`: include the Overload 2.0 rows (README RD-1), with D.
- `docs/planning/prd.md`: the public landing's description may mention the iPhone beta and the privacy line.
- `CLAUDE.md`: no change for D; its Overload 2.0 status sentence changes at release.
- `phase-3-architecture.md` §7.1, §7.2 and §12 question 8, `docs/planning/prd.md` and `architecture.md` (C's showcase and `ProfileVisibility`), carried from C.
