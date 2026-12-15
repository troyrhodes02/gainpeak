# Overload 2.0: owner test and release guide

**For:** you, the owner. **Written:** 2026-12-15, from the docs on `staging` at `a771c599` (D PR 4, #529).

This guide covers three things:

1. what Overload 2.0 added;
2. how to test it on your iPhone and in a browser;
3. the steps you take outside the code to move it from staging to Production.

**How to read it:**

- Every statement comes from a document in this repository. Each section names its source.
- Where the docs don't say something, this guide says **(not recorded; ask Claude)** rather than guessing.
- **Nothing here has been checked on a device or in a browser by Claude.** Every check in this guide is yours, and every one is still pending.
- **Production is not authorized.** Section 5 describes the steps. It does not perform them, and nothing in this guide changes Production.

**Words used in this guide:**

| Word | Meaning |
|---|---|
| Staging | The test copy of Overload. Its website runs from the `staging` branch and uses the `overload-dev` database, never Production's. |
| Production | The real app that lifters use, on `main`, with the Production database. |
| `overload-dev` | The development database. Staging's data lives here, and nothing in it is real. |
| OTA (over-the-air update) | New app code that the iPhone downloads without a new install. Staging OTAs go to the Expo `staging` channel. |
| Dev build | "Overload Dev", the development app on your iPhone (version 0.1.0 (4)). It talks to staging. |
| TestFlight build | "Overload" builds 1.0.0 (1) to (5), installed from TestFlight. They talk to **Production**. |
| Metro | The program on your Mac that serves the app's latest code straight to Overload Dev. |
| Migration | A change to the database's structure. 2.0 has three: `9x`, `9y` (not built) and `9z`. |
| Call | The progress, hold or deload tag on a lift. Calls are Pro. |
| Free-Pro period | A switch (`OVERLOAD_FREE_PRO_PERIOD`) that gives every account Pro, shown as "Pro — included for everyone". |
| Release A / release B | The two parts of the Production release: A is the website, the API and the migrations; B is the What's New notes, once the new iPhone build is with testers. |

---

## 1. Status in one screen

Sources: [README.md](README.md) status table; [D spec](o2-d-landing-integration/spec.md) Closeout; [D runbook](o2-d-landing-integration/runbook.md) §3 and §5.

**Is development done? Yes, for staging.** Every slice from A1 to D is merged into `staging`:

| Slice | State on staging |
|---|---|
| Phase 0 | Done (#462) |
| A1 Design system | Done (#463); dev build 0.1.0 (4) |
| A2 Navigation | Done (#464) |
| A3 Today and the workout | Done (#465 to #469, #480, #483) |
| A3b Add an exercise to a planned workout | Done (#470, #472, #473); `9x` applied to `overload-dev` only |
| A4b iPhone plan builder | Done (#478, #479, #481, #484); no migration |
| A4c lb/kg | **Not built** (see below) |
| A4 Supporting screens | Done (#486 to #493) |
| A5 Help & Learning Center | Done (#494 to #501) |
| A6 Entitlements and accessibility | Done (#502 to #509) |
| B Profile and Friends | Done (#510 to #518) |
| C Granular privacy | Done (#519 to #524); `9z` applied to `overload-dev` only |
| D Landing and integration | Done (#525 to #529) |

**What is still not built: A4c, the app-wide lb/kg setting.**

- It has a pitch, a design and a draft spec, and an integrity review (#471, #477). There is no code and no migration.
- `CLAUDE.md` requires A4b **and** A4c before 2.0 goes to Production, unless you waive A4c in writing (D runbook gate G2, OQ-D-4).
- Building it needs these steps, from the [A4c spec](o2-a4c-weight-units/spec.md):
  1. a UI preview;
  2. your approval of the upstream doc changes it names;
  3. an independent review of the migration;
  4. six PRs (S1 to S6);
  5. a new migration, `9y_weight_units`, applied to `overload-dev`.

**Optional code follow-ups.** None of these blocks your testing:

| Follow-up | What it is | Source |
|---|---|---|
| Visual tests and the free-Pro switch | The pricing and landing screenshot tests fail on the staging deployment because the free-Pro period is on there. Make those tests ignore that switch. | D spec RD-D-115 |
| `/login` and `/signup` social image | Their link-preview image points at `http://localhost:3000/…`, because `NEXT_PUBLIC_SITE_URL` isn't set in Vercel. Fix: set that variable (§5.1), or ask Claude for a code fallback. | D runbook §5 notes |
| `account.db` relation traversal | The account-scoped database client should refuse to follow a relation into another account's rows. No shipped query does this today. It needs a separate ticket and review. | C spec Closeout (security review 1, S1) |
| iPhone asset metadata | Strip hidden EXIF and XMP data from the app icon and splash image before the 2.0 TestFlight build. | D spec OQ-D-7 |

**You can start testing now.** Nothing else is in progress.

---

## 2. How to test

### 2.1 Web

- **Staging URL:** `https://overload-training-git-staging-wtrhodes02-gmailcoms-projects.vercel.app` (from [staging-environment.md](../../technical/staging-environment.md)).
  - It sits behind Vercel's login. Sign in to Vercel in the same browser first.
  - That doc says to confirm the URL in Vercel → the `staging` deployment → Domains.
- Staging uses the `overload-dev` database, never Production's. Nothing you do there touches real lifters.
- The A1 component gallery is at `/design-system` on staging. Production answers not-found there (A1 runbook §1).
- **Public pages** (landing, `/help`, `/pricing`): check them signed out, in a private window (D runbook §2).

### 2.2 iPhone

There are three ways to run Overload on your iPhone. Only the first two show 2.0.

| Way | What it runs | Has 2.0? | Talks to |
|---|---|---|---|
| **Overload Dev + Metro** | The latest code in the Mac's checkout, live | Yes | Staging (`overload-dev`) |
| **Overload Dev + a staging OTA** | A published snapshot on the Expo `staging` channel | Yes | Staging (`overload-dev`) |
| **Overload from TestFlight** (1.0.0 (1) to (5)) | Production builds | **No** | **Production** |

**Option 1: Overload Dev with Metro (what today's session set up).**

- Metro runs on the Mac at port 8081. The iPhone must be on the same Wi-Fi as the Mac.
- Open **Overload Dev**. If it reopens the last project, shake the phone and tap **Go home** to reach the launcher.
- Tap the listed development server, or tap **Enter URL manually** and enter `http://<your Mac's Wi-Fi address>:8081` (the 21d runbook's method).
  - On 2026-12-15 the Mac's home Wi-Fi address was `192.168.1.164`, so the URL was `http://192.168.1.164:8081`. The address can change when the Mac rejoins the network. On the Mac, run `ipconfig getifaddr en0` to read it, or ask Claude to launch Overload Dev on your phone for you (it can, while the phone is connected by cable and unlocked).
- **Check it worked:** You → gear → Settings → Diagnostics. "Running" reads "Metro (development)".
- **While you test this way, the Mac's checkout must stay on `staging`.** Metro serves whatever is checked out.

**Option 2: Overload Dev with a staging OTA.**

- This needs no Mac. It runs a published snapshot.
- **Latest staging OTA:** `bf83cea2` (D PR 2), on runtime `0b2196ff…`. D PR 4 needed no OTA: its one change (a What's New note) is served by the website (D Closeout item 10).
- **To open it** (21d runbook method):
  1. Open Overload Dev and go to the launcher (shake → Go home).
  2. Tap **Enter URL manually** and enter `https://u.expo.dev/3b322e4a-1bf6-422e-9feb-3aa859dffb46?channel-name=staging`. This opens the newest staging update for this runtime.
  3. Check You → gear → Settings → Diagnostics: "Running" reads "EAS update", and "Update group" starts `bf83cea2`.

**The difference.** Metro shows the code on the Mac right now, including anything not yet published. An OTA is a fixed snapshot that works anywhere with internet. For 2.0 testing today they show the same code, because `staging` has no changes after `bf83cea2` that need an OTA.

**The TestFlight builds don't have 2.0.**

- Builds 1.0.0 (1) to (5) run **Production** and contain none of 2.0 (D Closeout item 12).
- 2.0's iPhone screens need a new TestFlight build. A1 added a native module and fonts, so the installed builds can't receive 2.0 by OTA (D spec RD-D-43).
- Use them only for the old-build checks in §4.2.

### 2.3 Test accounts

**Make throwaway accounts with `npm run dev:test-account`** (the tool is in `apps/web/scripts/dev-test-account`).

- **Easiest: ask Claude to make them.**
- The tool works only on `overload-dev`. It refuses Production and any email not on a reserved test domain, such as `example.com`.
- It runs a dry run unless you add `--execute`.
- **The password** is written only to `~/.overload-dev/accounts/<email>.txt` and is never printed.
- **Make accounts on the day you test.** Each story is anchored to the account's own "today" when the command runs.
- The command's shape (the development values must already be exported in the shell; never paste them anywhere):

  ```bash
  npm run dev:test-account -- --email <name>@example.com --profile <profile> \
    --confirm-ref vdxrmfadikwzodjljbdi --execute
  ```

**Which profile to use:**

| Profile | What you get | Use it for |
|---|---|---|
| `standard` | Upper A today, two gyms, 32 finished workouts, Pro (comp). Bench shows Progress, Military Press shows Deload, Incline shows Hold. | Most checks: Today, the workout, the Spotlight, History, B and C |
| `gym` | Upper B today; machines trained at two gyms, and a third gym | Gym weights, the step chips (A3) |
| `free` | The `standard` story on the Free plan; every call withheld | Free checks (see §4.1 first) |
| `entitlement` | The `standard` story, Pro. Switch it with `--access free`, `--access pro` or `--access trial` | Free vs Pro on one account (A6) |
| `recovery` | Today's Upper A already started, Bench sets 1–2 logged | Resuming a workout |
| `missed` | Yesterday's workout never logged | The missed-day prompt |
| `scheduled-deload` | Today is a deload week | Deload banner and its "?" help |
| `no-plan` | No plan and no gyms | A4b: building a first block on iPhone |
| `summary` | The `standard` story, to finish and read the summary | The summary and progress cards |
| `bodyweight` | Bodyweight and fixed-target lifts | Bodyweight steppers, Spotlight wording |

**Special options:**

- `--overload2-invite`: makes a **new** account dated one day before the 2.0 cutover, so Today shows the one-time "Overload 2.0 is here" card (A5).
- `--access trial [--trial-days N]`: ends the account's comp Pro and starts a trial, so the plan reads "Pro — trial · N days left" (A6).
- The tool has more profiles (insight scenarios, library, gyms and others). They are listed in `apps/web/scripts/dev-test-account/profiles.ts`.

**Two accounts that are friends (needed for B and C).**

Profiles are private by default, so one of the two must be findable first. D's demo setup used these steps (D spec §9.1):

1. Make two accounts, for example A and B, with the `standard` profile. Each gets a username from its email, or set one with `--username`.
2. On B: Settings → Profile & privacy → turn on **"People can find me by username"**.
3. On A: find B by username and send a friend request.
4. On B: accept it. You may turn B's search switch off again afterwards.
5. For C's "not a friend" check, make a third account the same way.

**The two D demo accounts.**

- `overload_demo_sam` (Sam Rivera, `o2-d-demo@example.com`) and `overload_demo_jordan` (Jordan Lee, `o2-d-demo-friend@example.com`), on `overload-dev`. They are already friends.
- Their passwords are in `~/.overload-dev/accounts/`.
- **Use them only for D's optional iPhone screenshots** (§3, D check 5). The D runbook says they are "never used for anything else".
- Don't finish Sam's open workout, and don't change their settings. The landing screenshots show their current state.

### 2.4 Appearance and accessibility settings to vary

| Setting | iPhone | Web | Which slices ask for it |
|---|---|---|---|
| Light and dark | Settings → Display & Brightness | Your computer's appearance setting | Every slice; D's landing in both |
| Dynamic Type (Larger Text) | Settings → Accessibility → Display & Text Size → Larger Text, including the accessibility sizes | Browser zoom | A1, A3 (goal % stays on one line), A6, B, C |
| VoiceOver | Settings → Accessibility → VoiceOver | Keyboard only (Tab, arrow keys) on desktop | A3, A3b, A4b, A6, B, C |
| Reduce Motion | Settings → Accessibility → Motion | Your computer's reduce-motion setting | A3 (the swipe fades), A5 (the invitation closes with a fade), A6, B |
| Reduce Transparency | Settings → Accessibility → Display & Text Size | (iPhone only) | A1 (the tab bar turns solid), A6 |
| Increase Contrast and Bold Text | Settings → Accessibility → Display & Text Size | (iPhone only) | A6, B, C |

---

## 3. What was added, and how to test it

Each slice below has five parts:

- **What changed** for the lifter;
- **Free vs Pro**, where it matters;
- **How to test**: a checklist with the expected result. It keeps every check in the slice's runbook or Closeout;
- **Already covered by automated tests**: what you don't need to re-check by hand. It comes from the D spec §12.2 regression checklist, and D's full run (R4, R6) passed these;
- **Known limits or accepted risks.**

### Phase 0: governance and skills

Sources: [o2-00 spec](o2-00-design-governance/spec.md), [o2-00 runbook](o2-00-design-governance/runbook.md).

**What changed:** nothing a lifter sees. It recorded the binding decisions (README OD-1 to OD-16, RD-1 to RD-10) and the Layered design contract, and it added or updated the design skills and `CLAUDE.md`.

**How to test:**

- [ ] Optional: read the README's binding decisions and override any you disagree with.
- [ ] Owner doc step: add an Overload 2.0 row to `docs/planning/pitch-roadmap.md` (runs don't edit `docs/planning/`). Listed again in §5.1.

### A1: the Layered design system

Sources: [A1 spec](o2-a1-layered-design-system/spec.md), [A1 runbook](o2-a1-layered-design-system/runbook.md), README OD-15.

**What changed:**

- A new look on both clients: the Layered colours, cards, pill buttons and tags, in light and dark.
- A new font: Geist replaces Inter on the web and the iPhone.
- One icon set (the "icon map") shared by both clients.
- On iPhone: rings, sparklines and card gradients, drawn with a new native library. This is why a new dev build (0.1.0 (4)) was needed.
- Later change (OD-15, #475): **no glow.** Buttons are solid Overload blue with no halo. The A1 runbook's "glow on the primary" is out of date.

**Free vs Pro:** no difference. This is the foundation.

**How to test:**

- Web (staging URL):
  - [ ] Check login, Today, a workout, History and Settings in light and dark. Pass: the Layered palette and Geist everywhere.
  - [ ] Open `/design-system`. Pass: the gallery shows every component in both themes.
- iPhone (Overload Dev):
  - [ ] Settings → Diagnostics shows the staging API origin.
  - [ ] Geist type everywhere.
  - [ ] Cards: rounded corners, and a subtle top gradient in dark.
  - [ ] Pill buttons. The primary is solid blue with **no glow** (OD-15).
  - [ ] Tags in green, amber and blue fills.
  - [ ] Light and dark.
  - [ ] Larger Text.
  - [ ] Reduce Transparency: the tab bar turns solid.
  - [ ] Scroll long lists in dark mode (History, an exercise's history, the exercise library). Pass: no stutter. A run can't measure this.

**Already covered:** token, contrast and no-glow tests on both clients, and the gallery screenshot baselines (which passed in D's visual run).

**Known limits:** scroll smoothness and the SF Symbol icon names are device-only checks.

### A2: navigation

Sources: [A2 spec](o2-a2-navigation/spec.md), [A2 runbook](o2-a2-navigation/runbook.md), README OD-3 to OD-5.

**What changed:**

- Five destinations everywhere: **Today · History · Plan · Goals · You**.
- Phone web: five bottom tabs and no menu button.
- Tablet width: an icon rail.
- Desktop: a sidebar. Plan expands to Plan library, Exercises and Gyms. Help & guides, What's New and your account are at the bottom.
- Exercises and Gyms moved to Plan → Training resources.
- Today's icon is the sun on every client.
- The iPhone You tab keeps its old `more` route, so old links still work (RD-6).

**Free vs Pro:** no difference.

**How to test:**

- Web, phone width (or a narrow window):
  - [ ] Five tabs along the bottom.
  - [ ] They hide inside a workout and while typing.
  - [ ] Pinned buttons (New goal, New mesocycle) sit above them.
- Web, other widths:
  - [ ] Tablet width: the icon rail.
  - [ ] Desktop: the sidebar. Plan expands to Plan library, Exercises and Gyms. The bottom has Help & guides, What's New and your account with the gear.
- Web, screens:
  - [ ] You: the profile card, Friends and requests, Shared with me.
  - [ ] Settings holds Plan & Billing, What's New, Help & guides, Send feedback, (Admin, for you) and Sign out.
  - [ ] Plan ends with Training resources (Exercises, Gyms).
- iPhone:
  - [ ] You: the "?" and gear buttons and the profile card. No Exercises or Gyms rows.
  - [ ] Plan → Training resources opens Exercises and Gyms inside the Plan tab. Open one of each, then go Back.
  - [ ] Back and deep links behave (D spec §12.2).
  - Note: the A2 runbook's "More → Take a tour" check is replaced by A5's tours (Settings → Take a tour, or Help → Guided tours). Check tours under A5.

**Already covered:** navigation and shell tests on both clients.

### A3: Today and the workout

Sources: [A3 spec](o2-a3-today-workout/spec.md), [A3 runbook](o2-a3-today-workout/runbook.md) §1–§5, README OD-2, OD-6, OD-13.

**What changed:**

- **Today**, in order: the mark and the date, the greeting, the Strength Block card, the workout card, then Goals and Recent (on desktop, at the right).
  - The **Strength Block card** shows the block's name, "Week N of M", seven days with today in solid blue, week segments with deload weeks in amber, and the next deload.
  - The **workout card** shows the gym, the session, a set ring ("4 of 12"), each lift's call (Pro), Start or Resume, and Swap day · Skip workout · Wing-It.
- **Progress Spotlight:** one featured lift under the workout card, chosen by a fixed ranking (OD-6). It shows a sparkline and links to that lift's history.
- **The workout screen:**
  - the set editor sits inside the exercise card (no bottom dock);
  - a blue **Log set** button that reads, for example, "Log set 2 | 130 × 10";
  - a circular progress ring;
  - swipe between exercises;
  - All exercises;
  - the pencil for Correct.
- **Steppers** use a step suited to the equipment, for example "± 10" on a machine (OD-13). Typing any valid value always works.
- **The web workout summary:** the ring, Next time, goals, Make a progress card, Edit workout, Share, View in History.
- **Device fixes** (#467 to #469):
  - one continuous card gradient;
  - swipe-back fixed;
  - no jump when you switch tabs;
  - an "End of workout" card on the last exercise;
  - unitless step chips;
  - a new Plan order.

**Free vs Pro:**

- Pro sees each lift's call on Today, in the workout and on the summary.
- Free sees the plain list and one Pro note.
- **Spotlight on Free:** only a best set or a new best set, with "The e1RM trend and today's call are part of Pro." (A3 spec §14).

**How to test.** Use an account with an active block (`standard`), at phone width and desktop, in both appearances.

- Today, web (runbook §1):
  - [ ] The order is as above.
  - [ ] Block card: name and "Week N of M"; seven days with today solid blue. Tap a day to preview it. Segments with amber deload weeks; the Deload tag with the next deload week and its date.
  - [ ] Workout card: gym, session, set ring, calls (Pro) or plain list (Free), Start or Resume.
  - [ ] Swap day · Skip workout · Wing-It each ask before changing anything.
  - [ ] Goals: up to three rings, or "No active goals. Set one ›".
  - [ ] Recent: the last four finished workouts. Each opens its workout.
- Today, iPhone (runbook §2):
  - [ ] The same order and pieces.
  - [ ] Swap day opens the day picker.
  - [ ] Skip workout asks first.
  - [ ] Wing-It starts as before.
  - [ ] Tapping a goal opens it on the Goals tab.
  - [ ] Tapping a Recent row opens the workout in History.
- Spotlight (A3 spec §14–§15, D §12.2):
  - [ ] One featured lift under the workout card, with a sparkline. Tapping it opens that lift's history.
  - [ ] Goal % stays on one line at every text size.
- Workout, web (runbook §3). Start a planned workout.
  - [ ] Header: Back, the session name, "gym · date", and Finish. Finish asks first, then opens the summary.
  - [ ] Pager: dots and "Exercise 1 of N"; All exercises (tap to jump).
  - [ ] From tablet width: ‹ › buttons. ← → keys move between exercises when you're not typing in a box.
  - [ ] On a phone: swipe the card sideways. A swipe never starts in the set editor.
  - [ ] Card: set ring ("1 of 3"), the next-time call (Pro), "Last time", the saved sets (tap one to edit it), "SET 2 · NOW" and the later sets.
  - [ ] Editor: the weight starts from the offer and reps start empty.
  - [ ] − and + move the weight by the step. The step chip changes the step, never the value.
  - [ ] − on empty reps starts at the bottom of the range. RIR is unchanged.
  - [ ] Log set is pinned at the bottom, reads "Log set 2 | 130 × 10" and saves exactly that. History shows the same values.
  - [ ] After the last planned set, Log set becomes "Next: …" or "Finish workout".
  - [ ] Actions: Swap / Correct / Didn't do (and Add exercise), always in that order. One that doesn't apply is greyed, and hover or the screen reader gives the reason.
  - [ ] Summary: the ring, "gym · date · N sets", Next time (calls on Pro, one Pro note on Free), goals, and Make a progress card, Edit workout, Share, View in History, Done.
- Workout, iPhone (runbook §4):
  - [ ] Swipe between exercises; it feels and settles right. With Reduce Motion on, it fades.
  - [ ] VoiceOver: Previous and Next are actions on the exercise title.
  - [ ] The step chip opens an action sheet.
  - [ ] The Log set bar stays above the keyboard.
  - [ ] All exercises opens as a page sheet.
  - [ ] Summary: the ring and the meta line.
- Device fixes, iPhone in dark (runbook §5):
  - [ ] **Cards:** Today's block card, the missed-workout card, the Wing-It card and Plan's block card are one continuous surface, lighter at the top. No patch, seam or square corner. In light appearance: flat white cards.
  - [ ] **Swipe:** in a workout with three or more exercises, swipe left and right from the first, a middle and the last exercise. Each swipe moves one exercise, and nothing leaves the workout.
  - [ ] The header's back button returns to Today, and so does VoiceOver's two-finger scrub.
  - [ ] Typed weight and reps are still there when you come back to an exercise, and no swipe logs a set.
  - [ ] **Tabs:** switch tabs several times, also after leaving the app for a minute. Pass: no drop-and-float, no spinner. Pulling down still shows the spinner. On You, a pull also brings in a new friend request.
  - [ ] **End of workout:** on the last exercise with sets left, Up next is gone and an "End of workout" card lists what's left. "Go back to an exercise" opens All exercises. Nothing finishes until you tap Finish workout and confirm. The web shows the same card.
  - [ ] **Step labels:** the weight chip reads "± 5 ⌄" (or ± 10, ± 2.5) and the reps chip "± 1", with nothing cut off. VoiceOver says "Weight step, 5 pounds". Changing the step leaves the typed weight alone.
  - [ ] **Plan order:** block card, This week, Sessions, Training resources, then Plan Library. A small "Share" action sits at the block card's bottom right (VoiceOver: "Share block"). The web's `/plan` has the same order.

**Already covered:** set-editor, summary, Spotlight and workout-loop tests on both clients, plus a device-acceptance test file for the fixes.

**Known limits:**

- Haptics, swipe feel and keyboard behaviour are device-only.
- The A3 runbook says none of it has been checked on a device.

### A3b: add an exercise to a planned workout (migration `9x`)

Sources: [A3b spec](o2-a3b-planned-add-exercise/spec.md), [A3b runbook](o2-a3b-planned-add-exercise/runbook.md), README OD-7.

**What changed:**

- In any workout, not only Wing-It, **Add exercise** adds a lift **to that workout only**. Your plan stays the same.
- The added exercise shows an **Added** tag, sets 1, 2, 3, "+ Add set", and no target.
- You can **Remove** an added exercise before logging it.
- Edit workout (History) can add one to a finished planned workout.
- An added exercise gets **no** progress, hold or deload call. Its sets still count for records, the trend and goals.
- Database: migration `9x_planned_added_exercises`, applied to `overload-dev` only.

**Free vs Pro:** Add exercise is Free. An added exercise never has a call on either plan.

**How to test.** Use an account with an active block and today's session (runbook §2). Web and iPhone:

- [ ] **Add during a workout:** start today's workout and tap **Add exercise** in the action row.
  - The picker says "Added to this workout only. Your plan stays the same."
  - Choose an exercise not in the workout. It appears at the end with an **Added** tag, set rows 1, 2, 3, **+ Add set** and no target.
  - Log two sets.
- [ ] **The plan is unchanged:** Plan → the block → the session. The added exercise is not there.
- [ ] **Already in the workout:** try to add the workout's own planned exercise. The picker shows "In this workout", and choosing it opens its card. Nothing is added.
- [ ] **Remove:** add another exercise and tap **Remove** before logging. It leaves the workout. Adding it again brings it back.
- [ ] **Finish:** the summary and History show the added exercise with its tag and sets, in its place. An added exercise with no sets doesn't appear.
- [ ] **Edit workout:** in History, open the finished workout → Edit, add an exercise with a set, and save. The workout stays finished on the same day, and the exercise shows as Added.
- [ ] **Progression:** the added exercise has no call. Its sets appear in that exercise's history and records.
- [ ] **VoiceOver (iPhone):** the tag reads "Added to this workout". Add exercise is announced in the action row and the All exercises sheet.

**Already covered:** `planned-add-exercise` integration tests and the logging isolation suites.

**Known limits:**

- **Old builds:** TestFlight builds 1.0.0 (1) and (2), if still on their original code, would show an added exercise with a made-up 1–N rep target.
- How builds (3) to (5) show one in a planned workout is an open device check (A3b RD-A3b-8; §4.2 and §5.4 here).

### A4b: the iPhone plan builder

Sources: [A4b spec](o2-a4b-native-plan-builder/spec.md) (§1, §3, §16, Open Questions), [A4b design](o2-a4b-native-plan-builder/design.md).

**What changed (iPhone):**

- You can **create a block** (New block), **edit its details**, and **add, rename, duplicate, remove and place sessions** on days.
- You can **add, edit, replace, remove and reorder planned exercises**, and **add, edit and remove planned cardio**.
- A "To finish" checklist shows what's left before you can **Activate** a block ("Finish N items first.").
- On the **active** block:
  - the start date and training days are fixed;
  - Change day isn't offered;
  - Replace onto an occupied day is refused on both clients (a server fix).
- On a draft, an occupied day asks before replacing. The replaced session moves to "Not on the schedule".
- Where to start: Plan → **Edit block** (a capsule next to Share), Plan Library → **New block**, or **New block** on an empty Plan.
- Nothing here generates a plan, suggests sets or reps, or touches logged history. No migration.

**Free vs Pro:** plan building is Free (A4b RD-6).

**How to test** (iPhone; from the spec's acceptance criteria, because A4b has no runbook):

- [ ] **First block:** use a `no-plan` account: Plan → New block. Give it a name, a structure, a length and a deload cadence. A preset adds only named, empty sessions on its days.
- [ ] Add a session and an exercise. A new exercise opens with empty sets and reps. A backwards rep range is an error.
- [ ] Clear the To finish list, choose a start date, **Activate**, then start Today's workout.
- [ ] **Edit a draft:** add, rename, duplicate and remove sessions, and place them on days. An occupied day asks before replacing, and the replaced session appears under Not on the schedule.
- [ ] **Edit the active block** (Plan → Edit block):
  - the start date is read-only;
  - Change day isn't offered;
  - a taken day can't be chosen;
  - a session added on a free day creates no past missed days.
- [ ] A session with logged workouts can't be removed. The server's message shows and nothing changes.
- [ ] Reorder exercises, then tap Done.
- [ ] Add, edit (including a day change) and remove planned cardio. Logged cardio never changes.
- [ ] An archived exercise's slot can be replaced (sets and reps kept) or removed.
- [ ] Archived blocks show no edit controls. **Use again** makes a draft.
- [ ] Quality: VoiceOver labels and reorder actions, Dynamic Type at accessibility sizes, Reduce Motion, light and dark.

**Already covered:** `mobile-plan-builder` integration tests, iPhone `plan-builder` tests, and isolation cases (another account's ids answer 404).

**Known limits:**

- **Open question 1 (yours):** on an active block, can length and deload cadence still change? The default is yes, the same as the web. Changing the cadence re-labels which past weeks were deload weeks.
- No native date picker: start dates are today to six days ahead.
- No drag-and-drop.
- Plan import stays web-only.
- Old builds keep their read-only screens.

### A4c: lb/kg (not built)

Source: [A4c spec](o2-a4c-weight-units/spec.md).

**What it would add:** one per-account choice of pounds or kilograms. Every weight would be typed, stepped, suggested and shown in that unit. Pounds stay the stored value, and the typed kilograms are kept exactly. The design adds the setting as a Settings → Units row.

**Status:** draft spec and integrity review only (OVE-346). No code, no `9y`.

**Nothing to test.** Its decision is in §5.2.

### A4: supporting screens

Sources: [A4 spec](o2-a4-supporting-screens/spec.md) §1, §7, §8 and §12.

**What changed:**

- **History** has three segments: **Workouts · Calendar · Exercises**.
  - **History → Exercises** lists every lift you've logged, with its best set. Each row opens that lift's exercise page.
  - On desktop, History shows two panes.
- **The exercise page** (records, trend, sessions) opens from History, the Spotlight, the workout record, the summary, Goals and Plan → Exercises.
- **New best set:**
  - The tag shows in History and on the workout summary, with **Make a progress card**.
  - The iPhone summary gains Make a progress card.
- **Plan:**
  - sessions with icon tiles;
  - a **Change this week** row (swap a day or skip a workout, this week only);
  - **Open a shared workout** under Plan Library.
- **Goals:** rings in place of flat bars, and a calm "reached" card.
- **Settings** is grouped:
  - On the web, Account details and Profile & privacy get their own pages.
  - On iPhone, the account rows (What's New, Take a tour, Send feedback, Sign out, About, Diagnostics) moved from You into Settings.
- Progress cards and sharing screens are restyled.

**Free vs Pro:**

- Everything new is Free.
- On the exercise page, the Pro parts keep their gates: best e1RM, rep records, and the e1RM and weight trends. Free shows locked tiles or segments.

**How to test** (D spec §12.2: "History, Plan, Goals, Settings and cards on a device"; A4 has no runbook). Both clients:

- [ ] History → Exercises: every logged lift is listed. Search and sort work. A row opens its exercise page.
- [ ] Exercise page: records, trend and sessions. On Free, the Pro tiles are locked.
- [ ] Finish a workout with a new best set: the New best set tag shows on the summary and in History, and Make a progress card opens the card.
- [ ] Plan: Change this week opens the week's swap and skip controls, and each still asks first. Open a shared workout sits under Plan Library.
- [ ] Goals: rings, and the reached card. Goal % on one line at large text.
- [ ] Settings: the grouped list. On iPhone: Account details, Profile & privacy, Time zone, Plan & access, Appearance, What's New, Take a tour, Help & guides, Send feedback, Export, Privacy Policy, About, Diagnostics, Sign out and Delete account.
- [ ] Progress cards and the share screens look right in both themes.

**Already covered:** History, Goals, Settings and cards tests on both clients, plus the regenerated gallery baselines (#493).

**Known limits:** old builds never call the new History → Exercises list and ignore the new fields (A4 spec §9).

### A5: Help & Learning Center, tours and the 2.0 invitation

Sources: [A5 spec](o2-a5-help-learning-center/spec.md), [A5 design](o2-a5-help-learning-center/design.md) §5, §12–§14, README OD-10.

**What changed:**

- **Help & guides:**
  - 62 articles in eight topics (60 on iPhone);
  - search that understands plain questions;
  - suggested questions, and "Still stuck?";
  - where to find it: You → "?", Settings → Help & guides, and the desktop sidebar.
- **Public `/help`** for anyone. `/support` now redirects there.
- **Contextual "?" help.** A "?" opens a sheet with the answer, in these places:
  - beside a call in the workout ("Why +5 lb today?", repeating the call's own evidence; you never leave the workout);
  - beside RIR and the gym weight line;
  - on the deload banner;
  - on the Swap, Correct and Edit workout headers;
  - on the missed-day prompt;
  - on the exercise page;
  - on the iPhone builder's lock line;
  - on Profile & privacy.
- **Five short tours** replace the old 11-step tour:
  - Your first workout (60 sec);
  - Fix a logged workout (45 sec);
  - Plan your week (45 sec);
  - Share with a friend (40 sec);
  - What moved in Overload 2.0 (60 sec).
  - Start them from Help → Guided tours or Settings → Take a tour. Tours never enter a workout.
- **"Overload 2.0 is here"**: a one-time card on Today for accounts created before 2.0. It offers **Take the tour** or **Not now**. Answering it on either client ends it everywhere.
- No chatbot and no AI.

**Free vs Pro:** all Free. The call sheet only appears where the server already returned a call (Pro).

**How to test** (D spec §12.2: "Help sheet over a workout, tours, the 2.0 invitation once"; A5 has no runbook). Both clients:

- [ ] You → "?" opens Help & guides. Search "can friends see my best sets" and land on the right article.
- [ ] Open a topic and an article. A deep link ("Open …") opens the right screen.
- [ ] In a workout on a Pro account, tap "?" beside a call. A sheet explains it and you stay in the workout.
- [ ] Tap "?" beside RIR and on the deload banner (use the `scheduled-deload` profile).
- [ ] Help → Guided tours: run each of the five tours once. Each points at real controls, and none enters a workout.
- [ ] **Invitation:** make an account with `--overload2-invite`. Today shows "Overload 2.0 is here" between the greeting and the block card, with "See what moved in 60 seconds. We'll only ask once."
  - Take the tour runs "What moved".
  - Afterwards the card is gone on **both** the web and the iPhone.
  - On a second invite account, tap Not now: the card closes and doesn't return.
- [ ] Public `/help` signed out, in a private window.

**Already covered:** about 16 web help test files, the iPhone help, routes, contextual-help and invitation tests, the tour and invitation integration tests, and the public `/help` screenshot baselines (passed in D's visual run).

**Known limits:**

- **Shared help links point at Production** and 404 until 2.0 is promoted (RD-A5-22).
- The invitation is once per account across both clients (RD-A5-12). A tour finished or skipped on an old iPhone build after release A uses it up (RD-A5-39, accepted).
- There is no units article until A4c ships (RD-A5-20).
- Before the automatic first-run tour is turned on (`MOBILE_TOUR_AUTO_START`), 21l must refresh the account after the offer is spent (RD-A5-137).

### A6: entitlements and accessibility

Sources: [A6 spec](o2-a6-entitlement-accessibility/spec.md) §1, §6, §14, owner notes; README OD-11.

**What changed:**

- **One set of words** for every Pro note, lock line and the Free and Pro lists, used by both clients and `/pricing`.
- **One Pro note** (tinted, with sparkles, dismissible) and **one quiet lock line**.
- **"Couldn't check your plan."**
  - When the plan can't be checked, pages show every Free part with "Couldn't check your plan. Logging and your history work as usual." and **Retry**, instead of an error page.
  - The iPhone hides any cached Pro value when a refresh fails.
  - Unknown never reads as Free.
- **Accessibility on both clients:** keyboard, visible focus, Reduce Motion, Reduce Transparency, Increase Contrast, announcements, Dynamic Type and tap targets.
- No iPhone pricing, checkout or purchase links.

**Free vs Pro:**

- This slice changes only how Free and Pro **look**. The server's rules are unchanged.
- **Note:** the free-Pro period is on for the staging deployment (D RD-D-115). While it is on, every account shows "Pro — included for everyone" and no locks appear. See §4.1 to see Free states.

**How to test:**

- Plan states:
  - [ ] Free (with the free-Pro period off, §4.1): Today, the workout, the summary, History → Exercises and the exercise page show one Pro note or lock line each, with the same words on both clients.
  - [ ] Pro: the same surfaces show the calls and Pro tiles.
  - [ ] Trial (`--access trial`): the plan reads "Pro — trial · N days left".
  - [ ] Plan & Billing (web) and Plan & access (iPhone): the Free and Pro lists match `/pricing`. The iPhone has no price and no link.
- Device and browser accessibility:
  - [ ] VoiceOver on a segment, a week day and a muscle-group chip: does it read as a button with its selected state?
  - [ ] Are the week strip's narrow day cells comfortable to tap?
  - [ ] Do the Delete account links take a tap slightly above and below their text?
  - [ ] After logging a set, is the logged-set line read out whole?
  - [ ] Info banners stay silent, and the deload warning waits until you stop typing.
  - [ ] Dynamic Type at accessibility sizes, Reduce Motion, Reduce Transparency, Increase Contrast and Bold Text.
  - [ ] Desktop browsers: a full keyboard pass. Every control is reachable with Tab, with a visible focus ring.
- Not doable on staging:
  - [ ] Monthly, annual, canceling and grace states need a real Stripe test-mode subscription. This is an owner step, and staging can't seed it.
  - [ ] "Couldn't check your plan" can't be caused from data. Tests prove it (A6 §14).

**Already covered:** entitlement-state, words, plan-check, fail-closed and billing-gating tests on both clients and in integration; the keyboard visual test passed in D's run.

**Known limits:**

- **axe in CI** (an automated accessibility checker, `@axe-core/playwright`) was not added; the default is no (RD-A6-33). This is your decision.
- **The set-editor underline:** the focused weight and reps fields show a thicker accent underline instead of an outline box (RD-A6-101). Your decision: keep or change.
- **App Store review risk:** some billing words shipped on iPhone since 21j (for example "Renews monthly. Manage or cancel anytime.") are for the store billing pitch. A6 doesn't change them.
- One published release note (`2026-11-04-public-changelog`) was corrected in place (RD-A6-125). Revert it if you prefer the original.

### B: profile-first You and Friends

Sources: [B spec](o2-b-profile-friends/spec.md) Open Questions (owner notes and Closeout), README OD-8.

**What changed:**

- **You opens on your own profile:**
  - a placeholder avatar, display name, @username and bio;
  - counts: Workouts · Friends · Goals reached;
  - tabs: **Highlights**, **Blocks** and **Workouts**, with achievements.
  - **Only you see this.**
- **Friends and requests** are in one place. Blocked accounts are a row at the end of Friends.
- **A friend's profile** shows name, username, bio, the friend controls (Friends ▾ → Remove friend, "···" → Block) and **Between you** (what you've shared with each other).
- **Send a workout** from a friend's profile: a session, a recent workout or a block.
- A **You badge** on the tab counts waiting requests.
- `find` and `blocked` are now reserved usernames.
- No migration.

**Free vs Pro:**

- All Free. Highlights show no Pro lock or note on a Free account (B Closeout), and a failed plan check never hides them (RD-B-43).
- The profile shows best sets only. Pro records stay on the exercise page.

**How to test.** Use two befriended accounts A and B (§2.3) and a third for "not found". Check at phone width, 820 px and 1440 px in light and dark, and on iPhone.

- Web You (Closeout, PR 3 and PR 7):
  - [ ] Phone: the header row, stacked counts, name, handle line and bio, Edit profile, Find friends, the two rows, the tabs and the owner note. The tab list is one Tab stop, with arrow keys between tabs.
  - [ ] From 768 px: the desktop header with inline counts and Privacy. From 1024 px: the right column with the owner note.
  - [ ] Highlights tiles show "New ·" and a machine's gym, with no Pro lock on a Free account.
  - [ ] Achievements' "Show all (N)" expands and moves focus.
  - [ ] Blocks: the meta lines open the block.
  - [ ] Workouts: dot rows ("14 sets, 12 planned"). Calendar opens History at that month. A reload keeps the tab.
  - [ ] An account with a request and a pending invitation: subtitles, badges, and Accept or × from the side card.
  - [ ] A new account: zeros and empty lines. One without a username: "Your profile" and "Choose a username".
  - [ ] An account with a username and no display name shows the handle once. "Private profile" shows under the name when hidden from search, and nothing when findable.
  - [ ] An empty earlier month in Workouts reads "No workouts finished in {month}."; only this month says "yet".
  - [ ] `/help` lists "What your profile shows" under Friends and sharing.
- Web Friends (Closeout, PR 4):
  - [ ] Find people and Add.
  - [ ] On B, from A: Requested ▾ and Send a workout. On A, from B: Accept and Decline, with no Send.
  - [ ] After Accept: Friends ▾ and Send a workout. At 1440, the list and profile side by side.
  - [ ] Send a session, a recent workout and a block. You see "Sent to @…", and Between you gains the row.
  - [ ] With B accepting workouts from nobody: the refusal shows only after you confirm, and the picker stays open.
  - [ ] Remove friend and Block, with their confirmations. Blocked state: Unblock and the note, with no Send or Between you.
  - [ ] **Not found looks identical** for a related, an unrelated hidden and a missing username.
  - [ ] Keyboard through the list, menus and send dialog. × returns focus to Send a workout.
- iPhone You and badge (PR 5):
  - [ ] VoiceOver order and labels: handle, counts, rows, tabs with their selected state, tiles, achievements.
  - [ ] Dynamic Type at accessibility sizes: counts wrap under the avatar, Highlights in one column, Workouts in two.
  - [ ] The compact bar's fade is instant under Reduce Motion.
  - [ ] The You badge shows the count and hides at 0.
  - [ ] Calendar from Workouts opens History at that month.
- iPhone Friends and a friend's profile (PR 6):
  - [ ] Every relationship state on B's profile from A: none, Requested, Wants to be friends, Friends, blocked. Also not-found.
  - [ ] Remove friend and Block: Cancel changes nothing, and VoiceOver focus returns to the control.
  - [ ] Send a workout → each section → Send → Done returns to B's profile with Between you's new row.
  - [ ] Friends search, Accept and × on a request, Cancel on a sent request, Blocked accounts → Unblock.
  - [ ] Find people while hidden from search and with no username.
  - [ ] Dynamic Type, Reduce Motion, Increase Contrast and Bold Text.
- iPhone guidance (PR 7):
  - [ ] Help → Friends and sharing lists "What your profile shows", and its Open You link opens your profile.
  - [ ] Take a tour → Share with a friend points at your profile heading and the Friends row.
  - [ ] What's New lists "Your profile, and friends in one place" with no dialog.

**Already covered:** profile and social tests on both clients, and the profile-summary, friend-canary, send-to-person and social integration suites. D's full integration run (R6) covered B, closing B's earlier gap.

**Known limits and your decisions:**

- **`find` and `blocked`:** check `overload-dev` and Production for existing accounts with either username (read-only: `select user_id from profiles where username in ('find','blocked')`). Such an account keeps its name, but its web profile page can't be reached until it picks another.
- **Star or favorite:** the Highlights tab uses a star, which often means "favorite" elsewhere. Say if you want another icon.
- **"Block":** the Block confirmation's button is a plain "Block". A shared word for both clients is a copy follow-up (RD-B-131).
- The B release note is re-dated at Production.

### C: granular social privacy (migration `9z`)

Sources: [C spec](o2-c-granular-privacy/spec.md) §1, owner notes and Closeout; [C runbook](o2-c-granular-privacy/runbook.md) §2–§5; README OD-16.

**What changed:**

- Settings → Profile & privacy → **Shown to friends** has three rows. Each is **Only me** by default, and you can set each one to **Friends**:

  | Category | A friend sees | Never |
  |---|---|---|
  | New best sets | The names of up to four library lifts with a new best set in the 30 days before today | A weight, reps, e1RM, a date, a gym, a custom exercise name |
  | Workout count | The number of workouts finished before today | Which workouts, when, or what was in them |
  | Current block | "Week 3 of 6" | The block's name, sessions, exercises or dates |

- Only **accepted friends** see these. Strangers, requesters and blocked accounts never do. **There is no Public.**
- Each row saves at once ("Saving…", then "Saved").
- You → **What friends see** shows exactly what your friends see.
- A friend's profile gains a "Shown by {name}" section when they've chosen something.
- A fix from 27B: an account you blocked always reads as blocked, even if it blocks you back.
- New Help article "Choose what friends see", the tour's Friends step words, and a provisional What's New note.
- Database: migration `9z_profile_visibility`, applied to `overload-dev` only.

**Free vs Pro:** all Free (RD-C-18).

**How to test** (runbook §2, plus the Closeout's PR 2 to PR 4 checks). Use two befriended accounts A and B, plus a third account C.

- [ ] **Default.** On B, open A's profile. Pass: no "Shown by" section, and the privacy line reads "…and only what each person chooses to show them."
- [ ] **Turn one on.** On A: Settings → Profile & privacy → Shown to friends → New best sets → Friends. "Saved" appears.
  - On B, refresh A's profile: "Shown by {A}" lists lift names with "New best set", and no numbers or dates.
  - On A, You → What friends see shows the same.
- [ ] **Today doesn't show.**
  - On A, finish a workout with a new best on a lift not yet shown. On B, that lift and the extra workout don't appear until A's next day.
  - Then, on A, answer an earlier missed day with **Log it late** and finish it. On B, the count and the bests stay unchanged until A's next day.
- [ ] **Everything on.** On A, set every row to Friends. On B: up to four lift names, "Week N of M" with no block name anywhere, and the workout count. Nothing else: no weights, dates, gyms, goals or sessions.
- [ ] **Not a friend.** C sends A a request, or finds A by search. C opens A's profile: no section, whatever A chose.
- [ ] **Unfriend and block.** B removes A: B's view of A loses the section at once. A blocks B: B reads "We couldn't find that person."
- [ ] **Block fix.** A blocks C, then C blocks A back. On A, Friends → Blocked accounts still shows C, and C's profile reads "You blocked this account." with Unblock and no bio.
- [ ] **Off again.** A sets everything to Only me. B sees no section. A's You card reads "Friends see your name, username and bio. Nothing about your training is shown."
- [ ] **Web layout** (390, 820, 1440 px; light and dark):
  - Shown to friends sits between the search switch and Who can send you workouts.
  - Each row saves at once, survives a reload, and works with Tab and arrow keys.
  - What friends see sits under the tabs below 1024 px and in the side column from 1024 px.
- [ ] **iPhone:**
  - VoiceOver on the segmented controls and the save announcement;
  - Dynamic Type at accessibility sizes on a friend's section;
  - the haptics;
  - tapping one row twice quickly ends on the last choice;
  - with the network off, the change rolls back with a banner;
  - "See what friends see" and "Change" open the right section;
  - an account with no username.
- [ ] **Guidance, both clients:**
  - Help → Friends and sharing lists "Choose what friends see" after "What friends can see".
  - Its link opens Profile & privacy at Shown to friends. "Open You" opens You.
  - Searching "can friends see my best sets" or "hide my training from friends" lands on it.
  - Take a tour → Share with a friend: the Friends step reads "Find people by username and accept requests. Friends see only what you choose to show them."
  - What's New lists "Choose what friends see" with no dialog.
- [ ] Optional, read-only, in the `overload-dev` SQL editor (runbook §1): every profile is `only_me` for all three, and `relrowsecurity` is `true` for `profiles`.

**Already covered:**

- privacy guard tests;
- the iPhone `showcase` tests;
- the `friend-showcase`, `visibility` and `profile-visibility-migration` integration suites;
- the friend canary sweep.
- **Security reviews 1 and 2 both passed.**

**Known limits and accepted risks:**

- **Timing channels (RD-C-39):** a friend who looks every day can still learn:
  - which lift got a new best and on which day (it appears the day after the workout, and drops off about 31 days later);
  - when a block is activated, starts or is archived, and from the weekly rollover, the block's start weekday.
  - You must accept these in writing, or ask for a change (gate G7).
- **Old-build words:** B's and A5's "friends see nothing of your training" lines are staging-only. No Production build or OTA may ship them without C's rewrite (gate G4).
- **Privacy policy:** see §5.1 and gate G5.
- Best-set weights and block names are not part of this release.

### D: landing, screenshots, social image, BLIZZY clean-up, reserved usernames

Sources: [D spec](o2-d-landing-integration/spec.md), [D runbook](o2-d-landing-integration/runbook.md) §1, §2, §5.

**What changed:**

- **The landing page (`/`)** is in the Layered design, with eleven sections:
  - hero, Today, The call, The log, Per gym, Friends, Help, The boundary, Plans, Where it runs, Get started;
  - a phone header with no menu;
  - six links into Help;
  - the iPhone described as a private TestFlight beta for invited testers, with no install link;
  - the privacy line "Your training stays private. You choose what friends see.";
  - no price; with billing off it says only "Pro subscriptions aren't on sale yet.";
  - a changelog empty state that no longer says the product hasn't launched.
- **18 new screenshots** from two demo accounts on `overload-dev`, and a **social image** (1200 × 630) used by every public page.
- **BLIZZY clean-up:**
  - "CODE BLIZZY" is gone from every public page;
  - admin labels are neutral ("Creator campaign signups", "Promotion code");
  - the enum, data, discount and the in-app reminder for campaign accounts are kept.
- **Usernames:** a username **change** to a name that signup reserves (anything starting with `admin` or `overload`) is refused. Accounts that already have one keep it.
- One Help sentence now says "Your Free or Pro plan and billing are managed on the Overload website." (staging OTA `bf83cea2`).

**Free vs Pro:** public pages are open to everyone. The Free card lists the ten shipped Free lines, and the Pro card lists the Pro lines without plan import.

**How to test** (runbook §2). Use the staging URL, signed out, in a private window.

- [ ] **1. The landing on your iPhone (Safari)**, in light and dark:
  - the sections in the order above;
  - the header shows the logo, Sign in and Create account, with no menu button;
  - every Help link opens the right article;
  - no sideways scrolling, and the buttons are easy to tap.
- [ ] **2. The landing on a desktop browser**, at a wide and a narrow window, in light and dark: the screenshot pair, the Free and Pro cards, and "See pricing".
- [ ] **3. Words:** read every sentence against [design.md](o2-d-landing-integration/design.md) §5 and the claim ledger (spec §7). Approve them or mark changes (OQ-D-5).
- [ ] **4. Screenshots:** check each image for anything personal. Only Sam Rivera, Jordan Lee and their `overload_demo_…` handles may appear, never "Staging" or "Tester". Each image shows the screen its section describes.
- [ ] **5. iPhone captures (optional):** sign in to Overload Dev as `o2-d-demo@example.com`, take screenshots (side button + volume up) in light and dark, and hand them to Claude. Without this step, every phone frame stays a web capture.
- [ ] **6. Social image file:** open `/opengraph-image.png` on staging. Check the mark and the word "Overload" (no black logo, no glow) and the dark Today capture. How it unfurls in a message can't be checked until Production.
- [ ] **7. Admin:** the `/admin` overview tile reads "Creator campaign signups". `/admin/billing` shows "Promotion code" with BLIZZY's terms and redemption count.
- [ ] **8. Earlier slices' device checks:** this guide's sections above.
- [ ] **9. Usernames (optional):** in Settings → Profile on any staging account, try to change the username to `overload_test`. Pass: "That username isn't available." and nothing else changes.

**Already covered:** marketing, image-metadata and BLIZZY-removed unit tests, the rename refusal (`profile` integration test), and the public-page baselines.

**Known limits and accepted risks:**

- **The hero reads "Upper A is still open"**, because the demo workout stays in progress (RD-D-107, RD-D-114). Recapturing on a fresh day needs new demo handles.
- **The Spotlight screenshot opens on the Wing-It card** above the Spotlight.
- **Visual run on staging:** "Not passed: 11 failures, explained by RD-D-115". The pricing and landing baselines differ only because the free-Pro period is on for the staging deployment. The gallery, Help and keyboard baselines passed.
- **The hero's "then makes the call for every lift"** doesn't say the call is Pro. The Plans section and the closing card do (OQ-D-5).
- `/login` and `/signup` still point their social image at localhost until `NEXT_PUBLIC_SITE_URL` is set (§5.1).
- The link-preview unfurl stays unverified until Production (§5.8).

---

## 4. Cross-cutting test passes

### 4.1 Free vs Pro, and the free-Pro period on staging

Sources: A6 spec §14 and owner notes; D spec RD-D-115; [phase-3-architecture.md](phase-3-architecture.md) §9.

- **The free-Pro period is on for the staging deployment** (D RD-D-115). While it is on, every account, Free or trial, shows "Pro — included for everyone", and **no locks appear** (architecture §9 describes the same effect on Production).
- **To see Free states on staging,** turn the period off for staging, test, then turn it back on. A6 calls this an owner setting.
  - The switch is `OVERLOAD_FREE_PRO_PERIOD` in Vercel → Settings → Environment Variables, on the Preview scope for the `staging` branch.
  - Redeploy `staging` after each change.
  - This is reversible.
  - Steps:
    1. Vercel → the `overload-training` project → Settings → Environment Variables.
    2. Find `OVERLOAD_FREE_PRO_PERIOD`, the one scoped to **Preview (staging)**. Edit it.
    3. To turn the period off, set any value other than `true`, for example `false`. Only exactly `true` turns it on (`apps/web/src/lib/billing/config.ts`).
    4. Deployments → the latest `staging` deployment → ⋯ → **Redeploy**. Environment variables apply only to new deployments.
    5. When you're done, set it back to `true` and redeploy again.
  - Don't edit the Production-scoped copy of this variable. That changes Production.
  - While it is off, D's pricing and landing screenshot tests would match their baselines again (RD-D-115).
- **Accounts:**
  - `--profile free` for a Free account;
  - `--profile entitlement` with `--access free|pro|trial` to flip one account;
  - paid, canceling and past-due states need a real Stripe test-mode subscription (an owner step).
- **Checklist:**
  - [ ] **Free:** no call, Spotlight best set only with the lock line, locked exercise-page tiles, one Pro note per surface, and plan import locked (web).
  - [ ] **Pro:** calls, Spotlight trend and call, records and trends.
  - [ ] **iPhone on Free or Pro:** no price, no purchase link. "Plans and billing are managed on the Overload website."
  - [ ] **Production today** has the free-Pro period on, so lifters there see no locks either (A6 owner notes).

### 4.2 Old iPhone builds and compatibility (G11, RD-D-116)

Source: D spec Closeout item 12; D runbook §3 G11 and §4 step 5; A3b runbook §3.

**The code comparison is done** (D PR 4). Fields, enums, requests and new endpoints are compatible with builds 1.0.0 (1) to (5). Two things remain:

1. **The version gate can't separate builds.**
   - Every installed build reports version 1.0.0. The build number is display-only.
   - So "minimum 1.0.0 (3)" can't be set: 1.0.0 changes nothing, and anything higher sends **every** installed build to the update screen.
   - You decide OQ-D-9 (§5.2).
2. **The A3b device check.**
   - How do builds 1.0.0 (3) to (5) show a planned workout with an added exercise?
   - If one misstates it, the minimum version can't help. The options are to expire those builds once the 2.0 build is with testers, or to hold A3b.
   - **Setup:** this needs a Production account with an added exercise, which needs `9x` and the 2.0 web on Production. When and how to run it is not recorded; ask Claude.

**What old builds see after release A:**

- Builds (1) and (2) still on their original code would show an added exercise with a made-up 1–N target. Once they take Production update `3a091d71`, they render open-ended cards.
- Every build with Friends already handles C's blocked answer.
- Old builds never call the new endpoints and keep their old screens and words.

**Checklist:**

- [ ] On an installed TestFlight build (Production), confirm it still logs and reads normally after release A.
- [ ] The A3b check above.

### 4.3 Privacy with two (or three) accounts

Sources: B Closeout, C runbook §2.

- [ ] Run C's checks above with A, B and C.
- [ ] Run B's not-found check: identical for related, unrelated-hidden and missing usernames.
- [ ] A friend's profile shows only profile fields, Between you, and what the owner chose under Shown to friends. Nothing else about training.
- [ ] Your own You profile (counts, Highlights, Blocks, Workouts) is never visible to anyone else.

### 4.4 Light and dark, and accessibility

Sources: A1 runbook, A6 spec, D spec §12.2.

- [ ] Every screen you test, once in light and once in dark.
- [ ] One pass on iPhone with Larger Text at an accessibility size: Today, the workout, You and a friend's profile.
- [ ] One pass with VoiceOver: the workout (Previous and Next actions, the Added tag), the plan builder (reorder actions), You, and Shown to friends.
- [ ] One pass with Reduce Motion, Reduce Transparency, Increase Contrast and Bold Text on.
- [ ] One full keyboard pass on a desktop browser.

---

## 5. From staging to Production: your non-code steps

Sources: [D runbook](o2-d-landing-integration/runbook.md) §3–§5 (gates G1–G13, release A and B); D spec §13–§14 and Closeout; [A3b runbook](o2-a3b-planned-add-exercise/runbook.md) §3; [C runbook](o2-c-granular-privacy/runbook.md) §3–§5; [A4c spec](o2-a4c-weight-units/spec.md) §15.2; `CLAUDE.md`; [branching-and-release-workflow.md](../../pipeline/branching-and-release-workflow.md); [production-promotion-prompt.md](../../pipeline/production-promotion-prompt.md).

**The rules (`CLAUDE.md`):**

- Passing staging tests is **not** approval.
- Production migrations, billing changes and destructive steps need your explicit approval.
- A migration is applied by a human, from its runbook, with a backup taken immediately before.
- Claude prepares the release branch and PR but never merges into `main`.
- Publishing to the Expo `production` channel and anything in TestFlight or App Store Connect are your steps.

**Who:** "You" means you do it. "Ask Claude" means Claude does it when you ask. **Reversible:** yes, no or partly.

### 5.1 You can do these now, independent of 2.0

- [ ] **Fix Production's `/privacy` wording** (RD-C-124, RD-D-72). Who: you approve; ask Claude. Reversible: yes.
  - Production's policy says "No other Overload account can see your data". That has been inaccurate since Pitch 27 and 27B (released 2026-11-29): usernames, display names, bios, friendships and sent workouts are visible to other accounts.
  - The fix is a separate, small Production release: Claude prepares a release PR into `main` with only that text, and you review and merge it.
  - The wording isn't decided. C's staging wording (G5, below) is one option.
- [ ] **Set `NEXT_PUBLIC_SITE_URL` in Vercel** (D runbook §5 notes). Who: you. Reversible: yes.
  - It is unset in every Vercel environment, so `/login` and `/signup` point their social image at `http://localhost:3000/…`.
  - What to set: `NEXT_PUBLIC_SITE_URL` = `https://www.overloadtraining.app` (no trailing slash), on the **Production** environment only.
  - Leave it unset on Preview. Preview and staging pages are protected and never unfurl publicly.
  - Code reads it only for `metadataBase` in `apps/web/src/app/layout.tsx`. The public pages already use the canonical address.
  - It takes effect at the next deploy.
  - Alternative: ask Claude for a code fallback instead.
- [ ] **Upstream doc amendments.** Who: you, or ask Claude in a normal session (runs don't edit `docs/planning/`). Reversible: yes.
  - Add the Overload 2.0 rows to `docs/planning/pitch-roadmap.md`.
  - Add the landing's iPhone beta and privacy line, and C's showcase and `ProfileVisibility`, to `docs/planning/prd.md` and `architecture.md`.
  - Bring `phase-3-architecture.md` §7.1, §7.2 and §12 question 8 in line with C.
  - B's amendments: `overload-design-system` social rules 1 and 5, 27B RD-44, the optional `CLAUDE.md` line.
  - A6's amendments: architecture §9, the A1 contract §8.2 and §2.4, and the 21g, 21i and 21j specs.
  - A5 RD-A5-20 (A4c's units article).
  - (D Closeout item 13; B, C and A6 owner notes.)

### 5.2 Decisions needed first

Each has a default, so none blocks testing. Write your answers down: several must be "in writing".

| # | Decision | Default | Source |
|---|---|---|---|
| G1 | Approve Overload 2.0 for Production, in writing | Not approved | D runbook G1 |
| G2 / OQ-D-4 | **A4c: build it before the release, or waive it in writing** | No default; `CLAUDE.md` requires it | D RD-D-42 |
| OQ-D-1 | Delete the six unused landing photos (about 14 MB)? | Keep | D runbook §5 |
| OQ-D-2 | Publish a public 2.0 changelog entry on release day? (A draft is in D runbook §5) | No | D runbook §5 |
| OQ-D-3 | A public TestFlight link and a "Get the iPhone beta" button? | No | D runbook §5 |
| OQ-D-5 | Approve or edit the landing words, including the hero's "then makes the call for every lift" | As written | D runbook §5 |
| OQ-D-6 | Keep the in-app BLIZZY reminder for campaign accounts? | Keep | D runbook §5 |
| OQ-D-7 | Strip metadata from the iPhone icon and splash image before the 2.0 build? | Yes, as a small staging PR | D runbook §5 |
| OQ-D-9 | The version gate: (a) expire builds 1.0.0 (1) and (2) in TestFlight; (b) accept in writing that they may misshow an added exercise; (c) give the 2.0 build a new marketing version, for example 1.1.0 | (a) and (c) | D runbook §5 |
| G7 | Accept C's timing channels in writing, or ask for a change | Accepted by the run, pending yours | C RD-C-39 |
| G8 | axe in CI | No | A6 RD-A6-33 |
| G8 | The set-editor underline (accent line instead of an outline box) | As built | A6 RD-A6-101 |
| G8 | Existing `find` and `blocked` usernames on dev and Production | Keep their names; check with read-only SQL | B RD-B-93 |
| G8 | Highlights icon: star or another glyph | Star | B RD-B-44 |
| G8 | The B and C copy, and the shared word for "Block" | As written | B RD-B-131 |
| — | A4b: should length and deload cadence lock on an active block? | No lock (same as web) | A4b Open Question 1 |
| — | A5: shared help links point at Production until 2.0 ships | Accepted | RD-A5-22 |
| — | A5: refresh the account before `MOBILE_TOUR_AUTO_START` is turned on | Required at 21l | RD-A5-137 |
| — | A5/D: an old-build tour after release A spends the web's 2.0 invitation | Accepted | RD-A5-39 |
| — | A6: App Store review-risk billing words on iPhone | Left for the store billing pitch | A6 owner notes |
| — | A6: revert the corrected `2026-11-04-public-changelog` note? | Keep the correction | RD-A6-125 |
| — | C: the prefix for the next migration after `9z` (for example `9za_…`) | Decide before it is written | C owner notes |
| — | If A4c is built: release order (with or after 2.0), stepper snapping, and kg steps | With or after 2.0; no snap; steps as drafted | A4c Open Questions 1, 3, 4 |

### 5.3 Staging sign-off

- [ ] **G3:** every device and browser check in §3 and §4 passes. Who: you. If something fails, ask Claude for a fix on staging and re-check.
- [ ] **G1:** you approve 2.0 for Production in writing. Who: you.
- [ ] **G2:** A4c is built, reviewed and staging-tested, or you've waived it in writing. Who: you decide; ask Claude to build it.

### 5.4 Pre-release checks

- [ ] **G4, words in installed iPhone builds** (C runbook §3 item 1). Who: ask Claude. Reversible: n/a (a check).
  - Re-run the `git grep` against the commits builds 1.0.0 (3) to (5) were built from.
  - If any carries a "friends see nothing of your training" line, choose one: an OTA per affected runtime, a new build, or accept the old words in writing.
- [ ] **G5, privacy policy.** Who: you. Reversible: yes.
  - Read staging's `/privacy` (C's wording, dated 2026-12-15) and approve it or give your own:

    > No other Overload account can see your data, except your username, display name and bio, to people who can open your profile; the workouts and blocks you choose to send; and anything you turn on under Shown to friends, which only your friends see.

- [ ] **G6, App Store privacy answers.** Who: you, in App Store Connect. Reversible: yes (editable). Review the privacy label, because friends may see opt-in training information.
- [ ] **G11, mobile API compatibility.** Who: ask Claude. The check is re-run and its result goes in the release PR. The A3b device check (§4.2) is yours.
- [ ] **G12, demo handles not held on Production.** Who: you. Read-only.
  - In the Production SQL editor:

    ```sql
    select count(*) from profiles where username in ('overload_demo_sam','overload_demo_jordan');
    ```

  - It must be `0`. If not, stop: the screenshots must be retaken with other handles.
  - Optional: count the existing names the new rule reserves:

    ```sql
    select count(*) from profiles where replace(username,'_','') like 'overload%' or replace(username,'_','') like 'admin%';
    ```

    Those accounts keep their names.
- [ ] **G13, #460 and build 1.0.0 (5).** Who: you. Reversible: n/a.
  - Check in App Store Connect whether build (5) is available to testers in "iOS Overload Beta", and whether #460 is merged. Today #460 is an open draft, and build (5) is uploaded but not recorded as available.
  - If build (5) reaches testers before the 2.0 build, the interim Help & guides note ("It comes to iPhone with the next TestFlight build") would point at (5), which has no Help. Re-word or hold that note.
- [ ] **OQ-D-9 (a): expire builds 1.0.0 (1) and (2)** in App Store Connect → TestFlight, before release A (the default). Who: you. Reversible: treat it as **no**. No record shows either is already expired.
- [ ] **G9 and G10:** D's decisions (§5.2) and the migration plan (§5.5 step 6) are settled.

### 5.5 Release A: the website, the API and the migrations

These steps are in this order (D runbook §4).

- [ ] **1. Build the release branch and PR.** Who: ask Claude. Reversible: yes (nothing ships until you merge).
  - After G1, ask Claude to run the promotion prompt (`docs/pipeline/production-promotion-prompt.md`) for Overload 2.0.
  - Claude cuts a fresh branch from `main` with the approved 2.0 commits (0, A1 to C, D, and A4c if approved). It checks the diff against `staging`.
  - It reconciles `entries.ts` with #460:
    - if #460 merged, it keeps `main`'s two notes;
    - if not, it drops staging's two `2026-12-06-*` entries.
  - If a slice is held back, the landing's fallbacks apply. If A1, A2, A3, A4 or A6 is held, D is held too.
- [ ] **2. Migrations in the branch.**
  - `9x_planned_added_exercises`, then `9y_weight_units` (only if A4c ships), then `9z_profile_visibility`, with nothing unapproved between them.
  - **Order caveat:**
    - Prisma applies migrations in name order.
    - If A4c ships later, `9z` goes now without `9y`, and `9y` is applied after it in a later release.
    - Prisma does apply an earlier-named migration that was skipped. C proved this on a test database only, not on a live project (RD-C-62).
    - **`9y` exists only once A4c is built.**
- [ ] **3. What's New in release A.**
  - Remove the six held 2.0 notes (they return in release B).
  - Keep the 2.0 invitation's note, `2026-12-09-help-and-guides`. Re-date its id and date to release day, and change `OVERLOAD_2_NOTE_ID` to match. This sets the invitation's cutover.
  - Add the public entry if OQ-D-2 is yes.
  - Claude makes these changes in the branch.
- [ ] **4. G11 result** is in the release PR. You check it before approving.
- [ ] **5. App config: minimum app version.** Who: you decide (OQ-D-9), before this step. Per RD-D-116, setting `MOBILE_MIN_APP_VERSION` to 1.0.0 changes nothing, and anything higher sends every installed build, (1) to (5), to the update screen. So the levers for builds (1) and (2) are OQ-D-9's expiry and new version, not the minimum.
- [ ] **6. Back up, then migrate.** Who: you, on your machine, with the Production migration connection from your own secure store. Never paste it into a chat.
  - Reversible: **partly**. `9x` is additive and stays. `9z` can be dropped only after the web code is rolled back (its choices are lost). `9y`'s columns are never dropped.
  - Steps:
    1. Take a backup immediately before (Supabase dashboard → Database → Backups, or `pg_dump`). Note its time.
    2. Apply the pending migrations:

       ```bash
       DIRECT_URL="<overload-prod migration connection>" npx prisma migrate deploy
       ```

    3. Run `npx prisma migrate status`. Pass: nothing pending or failed.
    4. Verify `9x` with A3b runbook §3 step 5 (read-only):
       - `logged_exercises.added_at` exists, is nullable, and every row is NULL;
       - the constraint `logged_exercises_added_shape_check` exists;
       - `logged_sessions_kind_shape_check` allows a planned workout's `gym_id` and still requires it on a Wing-It workout;
       - `\df+ overload_logged_exercise_snapshot_matches_kind` shows the 9x body;
       - the trigger `logged_exercises_snapshot_matches_kind` lists `added_at` in its `UPDATE OF` columns.
    5. Verify `9z` with C runbook §4 step 4: every profile is `only_me` for all three columns, and `relrowsecurity = true` for `profiles`.
    6. If `9y` ships, run A4c §15.2's before and after queries around it. They must match.
- [ ] **7. Merge and deploy the release PR.** Who: you. Reversible: yes (redeploy the previous web build). **Never before step 6:** the new code reads the new columns. Check that the Production deployment is Ready.
- [ ] **8. Smoke test** with two Production accounts you own. Who: you.
  - Today, a workout with an added exercise, History, Help, You, a friend's profile with nothing shown, and Settings → Profile & privacy.
  - C runbook §2 steps 1, 2 and 8.
- [ ] **9. The landing on Production.** Who: you.
  - Open `/` signed out. Every landing claim must now be true.
  - Paste `https://www.overloadtraining.app/` into a message or a link-preview tool. Check that the social image and its alt text unfurl. This is the first point this can be checked.
  - **Re-run G12's first query.** It must still be `0`.
- [ ] **10. Privacy policy live.** Who: you. Confirm `https://www.overloadtraining.app/privacy` shows the approved wording.

### 5.6 The iPhone 2.0 build

A new TestFlight build is required. 2.0 added a native module and fonts, so installed builds can't receive it by OTA (RD-D-43).

- [ ] **Before the build:**
  - OQ-D-7: ask Claude to strip the icon and splash metadata in a small staging PR.
  - OQ-D-9 (c): ask Claude to give the build a new marketing version, for example 1.1.0. Every build so far reports 1.0.0. The exact change isn't recorded; ask Claude.
  - Reversible: yes, before upload.
- [ ] **11. Build and submit.** Who: you (`CLAUDE.md`: building for or submitting to TestFlight is a human step). Reversible: **no** once uploaded; a build can only be expired.
  - From the release commit on `main`, in `apps/mobile`, run `npx eas-cli build --platform ios --profile production`, then submit it with the non-interactive recipe in the 21l and 1.0.0 (3) records.
  - In App Store Connect:
    1. wait for processing;
    2. add the build to **"iOS Overload Beta"**;
    3. pass Beta App Review;
    4. check that it shows **Testing** and the group still lists its testers.
- [ ] **12. Production OTA, if any.** Who: you, with `npm run mobile:update:production`. Reversible: hard to undo.
  - Only after the new build is with testers, and only for **its** runtime. Never publish a 2.0 bundle to an older runtime.
  - No OTA is needed right after the build: the build already contains its code.
  - Use a Production OTA only for a later fix to that same build.

### 5.7 Release B and the sync

- [ ] **13. The held What's New notes.** Who: ask Claude to prepare; you merge. Reversible: yes.
  - A separate PR into `main`, opened as a draft and merged **only once the new build is with testers** in "iOS Overload Beta". It:
    - adds the six held notes, re-dated to that day;
    - ends each iPhone note with "Testers can update in TestFlight.";
    - corrects the Help & guides note back to A5's words ("Tap ? on You for Help & guides: …");
    - adds #460's two notes, re-dated, if #460 was closed unmerged.
  - After the merge, check What's New on the new build and on the web.
  - #460 and build 1.0.0 (5) follow their own plan (G13). If build (5) is never made available, #460's notes join release B.
- [ ] **14. Sync `main` into `staging`, and record the release.** Who: ask Claude. Reversible: yes. Claude keeps unfinished work, resolves `entries.ts` and `invitation.ts` to `main`'s versions, and writes the release record in `docs/releases/`.
- [ ] After the release, `CLAUDE.md`'s status paragraph is updated to say 2.0 is released (D Closeout item 13). Who: ask Claude.

### 5.8 After the release

- [ ] The link-preview unfurl of `https://www.overloadtraining.app/` (step 9).
- [ ] G12's first query again (step 9).
- [ ] Production smoke checks with your two accounts (step 8), and What's New on the new build (step 13).
- [ ] An installed old TestFlight build still logs and reads normally (§4.2).

### 5.9 If you need to roll back

Source: D runbook §4 "Rollback"; A3b runbook §3; C runbook §4; A4c §15.2.

- **Web:** redeploy the previous web build.
- **`9x`:** stays (additive). Never drop the column while any row has `added_at` set.
- **`9z`:** drop it only after the web code that reads it is rolled back, with C runbook §4's SQL. Lifters' visibility choices are lost; no training data is touched.
- **`9y` (if shipped):** roll back the code only, and never drop the columns.
- **The username rule:** needs no data rollback.
- **Old TestFlight builds** stay installable unless expired.

### 5.10 Billing

**Nothing in Overload 2.0 changes Stripe, prices, the trial or the free-Pro switch** (README OD-11; A6 and D specs: "Billing: no change"). The iPhone still has no price, purchase link or checkout. If you ever take web payments live, that is separate, and follows [payments-go-live-checklist.md](../../planning/payments-go-live-checklist.md).

---

## 6. Appendix

### 6.1 PRs per slice

| Slice | PRs into `staging` |
|---|---|
| Phase 0 | #462; later amendments #475 (no glow), #476 (iPhone plan builder approved) |
| A1 | #463 |
| A2 | #464 |
| A3 | #465 (Today), #466 (workout), #467–#469 (device fixes), #480 and #483 (Spotlight) |
| A3b | #470, #472 (`9x`), #473 (UI), #474 (status) |
| A4b | #471 (drafts, with A4c), #478, #479, #481, #482 (status), #484 (guidance) |
| A4c | #471 (drafts), #477 (integrity review); no code |
| A4 | #485 (docs), #486–#493 |
| A5 | #494 (docs), #495–#501 |
| A6 | #502 (docs), #503–#509 |
| B | #510 (docs), #511–#517, #518 (closeout) |
| C | #519 (docs), #520–#523, #524 (closeout) |
| D | #525 (docs), #526–#529 |

### 6.2 Latest staging OTA per slice

From the D Closeout item 10. All are on runtime `0b2196ff5ede4b68a0e0ba9201ef3ad4da939731`, dev build 0.1.0 (4). No slice after A1 changed the runtime.

| Slice | OTA |
|---|---|
| A2 | `68ea6b4a` |
| A3 Spotlight | `01264651` |
| A3b | `55bb9f51` |
| A4b | `0555505a` |
| A4 | `5adbf8ad` |
| A5 | up to `95913804` |
| A6 | up to `f78c01e1` |
| B | `df71b23c`, `92e8097e`, `8ddd687b` |
| C | `d77f3a12`, `e2c5d206` |
| D PR 2 (the latest) | `bf83cea2` |

### 6.3 Builds

| Build | Runs | Embedded code | Runtime | Notes |
|---|---|---|---|---|
| Overload Dev 0.1.0 (4) | Staging | (OTA or Metro) | `0b2196ff…` | Has 2.0 |
| 1.0.0 (1) | Production | `ee38aa4` | `920ec3f2` | Takes Production update `3a091d71`; no record of expiry |
| 1.0.0 (2) | Production | `b23beaa` | `920ec3f2` | Takes `3a091d71` |
| 1.0.0 (3) | Production | `c2f3eb6` | `920ec3f2` | Takes `3a091d71` |
| 1.0.0 (4) | Production | `2f48887` | `ce409536` | — |
| 1.0.0 (5) | Production | `e617f30` | `bf0aa15a` | Uploaded; available once your App Store Connect steps and #460 are done |

Source: D Closeout item 12; release records in `docs/releases/`. None of the 1.0.0 builds has 2.0.

### 6.4 Migrations

| Migration | Slice | `overload-dev` | Production |
|---|---|---|---|
| `9x_planned_added_exercises` | A3b | Applied | Not applied |
| `9y_weight_units` | A4c | **Doesn't exist** | — |
| `9z_profile_visibility` | C | Applied | Not applied |

On Production, `9x` follows `9w_privacy_defaults` (A3b runbook §3).

### 6.5 Links

| Slice | Spec | Runbook | Closeout or owner notes |
|---|---|---|---|
| Program | [README](README.md), [brief](program-brief.md), [architecture](phase-3-architecture.md) | — | — |
| 0 | [spec](o2-00-design-governance/spec.md) | [runbook](o2-00-design-governance/runbook.md) | — |
| A1 | [spec](o2-a1-layered-design-system/spec.md) | [runbook](o2-a1-layered-design-system/runbook.md) | — |
| A2 | [spec](o2-a2-navigation/spec.md) | [runbook](o2-a2-navigation/runbook.md) | — |
| A3 | [spec](o2-a3-today-workout/spec.md) | [runbook](o2-a3-today-workout/runbook.md) | spec "Device acceptance" |
| A3b | [spec](o2-a3b-planned-add-exercise/spec.md) | [runbook](o2-a3b-planned-add-exercise/runbook.md) | — |
| A4b | [spec](o2-a4b-native-plan-builder/spec.md) | (none) | spec Open Questions |
| A4c | [spec](o2-a4c-weight-units/spec.md) | (none; spec §15) | spec Open Questions |
| A4 | [spec](o2-a4-supporting-screens/spec.md) | (none) | — |
| A5 | [spec](o2-a5-help-learning-center/spec.md) | (none) | spec Open Questions (owner notes) |
| A6 | [spec](o2-a6-entitlement-accessibility/spec.md) | (none) | spec Open Questions (owner notes) |
| B | [spec](o2-b-profile-friends/spec.md) | (none) | spec Open Questions (Closeout) |
| C | [spec](o2-c-granular-privacy/spec.md) | [runbook](o2-c-granular-privacy/runbook.md) | spec Open Questions (Closeout) |
| D | [spec](o2-d-landing-integration/spec.md) | [runbook](o2-d-landing-integration/runbook.md) | spec "Closeout" (the program's final report) |

### 6.6 Not recorded in the docs (ask Claude)

- When and how to set up the A3b old-build check (it needs `9x` and the 2.0 web on Production).
- Where the marketing version is changed for the 2.0 build (OQ-D-9 c). Answer: it's a code change, `PRODUCTION_VERSION` in `apps/mobile/app.config.ts` (now `"1.0.0"`). Ask Claude to make it on the release branch. It is a native build input, so it ships in the new build only, never by OTA.
