# Overload 2.0 · C — Granular Social Privacy (design)

**Version:** 0.2 (draft, 2026-12-14; security review of #519 applied)
**Pitch source:** [pitch.md](pitch.md) (the owner's brief §7 "Additional social privacy features" and Phase C).
**Focus:**

- opt-in categories a lifter may show to friends, each Only me by default: **New best sets** (lift names only) is the baseline; **Workout count** and **Current block** are drawn here so the owner can judge them, and are built only if the owner approves them (spec OD-C-2, OD-C-3, Gate 0);
- the controls for them in Settings → Profile & privacy;
- what a friend sees on your profile, and the exact preview of it on your own;
- the relationship states that must stay indistinguishable, including the block and suspension fix;
- every word on both clients that said friends never see training.

**Inputs:**

- the program contract [../o2-00-design-governance/design.md](../o2-00-design-governance/design.md) (§3 type, §5.1 `Row`, `Note`, `SegmentedControl`, `SectionLabel`, `EmptyState`, §6 icons, §8 motion, §9 accessibility, §13 voice);
- the README decisions OD-8, OD-9, OD-11, OD-15 and RD-9;
- [../phase-3-architecture.md](../phase-3-architecture.md) §7.1–§7.4 (§7.4 is binding), §9, §12 question 8, §13 Phase C;
- the Phase B docs: [../o2-b-profile-friends/design.md](../o2-b-profile-friends/design.md) §6.1, §6.8, §6.9, §11, and [spec](../o2-b-profile-friends/spec.md) RD-B-2, RD-B-3, RD-B-14, RD-B-42, RD-B-95;
- the boards:
  - `p3s-friend-*` (binding: the friend profile's structure, Friends ▾, Send a workout, Between you, the privacy line);
  - `p3s-settings-*` (binding: the Settings list; the Profile & privacy row);
  - `p3s-states-*` frames 1–7 (binding: the relationship states and the shipped Profile & privacy screen, frame 7);
  - `p3s-friendOptIn-*` and `p3s-states-*` frame 8 (**not binding**, README: proposals whose data exposure only this phase's spec and security review may approve). They set the layout of the friend section and the settings section; their content is cut to what §7.4 allows (§14).
- the shipped code: `apps/web/src/lib/data/social-access.ts`, `lib/social/profiles.ts`, `lib/profile/*`, `components/social/privacy-form.tsx`, `components/social/person-profile.tsx`, `components/profile/notes.tsx`, `app/(app)/settings/privacy/page.tsx`, `app/(app)/people/[username]/page.tsx`, `app/(app)/you/page.tsx`; `apps/mobile/src/social/MyProfileScreen.tsx`, `PersonScreen.tsx`, `profile/ProfileScreen.tsx`, `profile/Notes.tsx`.

## 1. Vision

You decide, one thing at a time, whether your friends may see that you have been training. Turn on New best sets and a friend opening your profile sees "Romanian Deadlift" and "Barbell Bench Press" under "Shown by Sam Rivera", with no numbers. If the owner approves Current block (OD-C-3), turning it on shows "Week 4 of 6", without the block's name. Nobody who is not your friend ever sees any of it, and your own profile shows you exactly what your friends see, so nothing is a surprise.

## 2. Design principles

1. **Off until you say so.** Every category starts at Only me, for new and existing accounts alike. Nothing is backfilled and nothing is suggested by a banner or a nudge.
2. **Friends, and only friends.** Requesters, people you asked, strangers who can find you, blocked and blocking accounts never see a category, whatever you chose.
3. **Show what, not how much.** Library lift names; and only if the owner approves them, a count and a block's week. Never a weight, reps, a date, a gym or a goal (architecture §7.4). Architecture §7.4 also says "never … plans" and "Counts on your own profile are yours alone": a block's week is plan information and the workout count is a count, so those two categories conflict with §7.4 and are owner gates (spec RD-C-47, OD-C-2, OD-C-3), not something this design may narrow away. (v0.1 read "plans" as "a plan's insides"; that reading is withdrawn.)
4. **What you see is what they get.** The You preview is the friend view: the same server projection, the same component.
5. **Hidden looks like missing; off looks like empty.** A category that is off and one that has nothing to show read the same. Missing, hidden, suspended and blocking accounts read the same. An account you blocked always reads as blocked.
6. **Say it plainly where it changes.** Every line that promised "friends never see your training" is rewritten to say what is true now, on both clients and in Help.

## 3. What ships today, and what C changes

| Area | Today (27B, 27C, B) | C |
|---|---|---|
| Profile & privacy (web `/settings/privacy`, iPhone `more/profile-social`) | Display name, bio, "People can find me by username", "Who can send me workouts" (Anyone · Friends only · Nobody), Save; intro "…Never your training." | A **SHOWN TO FRIENDS** card after the search switch: one row per built category (New best sets, plus Workout count and Current block week if approved), each Only me \| Friends, saved at once; a footer note; the intro rewritten (§6.1) |
| A friend's profile | Name, handle, relationship, bio, controls, Send a workout, Between you, the privacy line "…never shown, even to friends." | **SHOWN BY {NAME}** above Between you when the friend shows something; the privacy line rewritten; a "shown because" note when something is shown (§6.2) |
| Any other relationship | As B | Unchanged, except the incoming-request note (§6.4) |
| You (your profile) | Owner note "Only you see Highlights, Blocks and Workouts. Friends see your name, username and bio." | **WHAT FRIENDS SEE** card above the owner note (§6.3); owner note's second sentence rewritten |
| You blocked someone who blocked you back, or was suspended | Their profile reads not found while they stay in Blocked accounts | Their profile reads "You blocked this account." with Unblock, always (§6.5) |

## 4. Visual language

| Element | Token use |
|---|---|
| Section cards | `Card` (`surface`, dark top gradient), radius 20; grouped rows radius 18 |
| Category row | title `bodyStrong` in `text`; description `caption` in `textSecondary`; the control on its own line below, full width on phone, 240 px trailing on desktop |
| Only me \| Friends | `SegmentedControl` (shipped): track `surfaceInset`, selected segment `surface` with `edgeStrong` ring and `text`; unselected `textSecondary`. Never the accent: a privacy choice is not a call to action |
| New best tile (friend view) | `Card` radius 16; a 16 px `newBestSet` (trophy) glyph in `recordText` beside the caption "New best set"; the lift name in `headline`, two lines at most. "New best set" is blue, never gold (design system) |
| Current block / Workout count rows | `Row` with a 36 px icon tile (`blocks` layers; `workouts` calendar-check); title `bodyStrong`; subtitle `caption` |
| Notes | `Note`: `surfaceRaised`, 1 px `edge`, leading icon in `textSecondary`, `callout`, first clause bold |
| Save state | `caption` in `textSecondary` ("Saved"); failure `Banner` destructive tone |

No accent fill except primary buttons that already exist (Send a workout). No glow (OD-15). Both themes token-only.

## 5. Information architecture

```
Settings → Profile & privacy (web /settings/privacy · iPhone more/profile-social)
├── PROFILE: Display name · Bio                       (shipped form, Save)
├── SEARCH: People can find me by username            (shipped form, Save)
├── SHOWN TO FRIENDS                                  (new; each row saves at once)
│   ├── New best sets          [Only me | Friends]   (baseline)
│   ├── Current block week     [Only me | Friends]   (OD-C-3 only)
│   ├── Workout count          [Only me | Friends]   (OD-C-2 only)
│   └── footer note · "See what friends see" → You
├── WHO CAN SEND ME WORKOUTS (shipped form, Save)
└── Blocked accounts · N

Friend profile (iPhone more/person/[username] · web /people/[username])
├── avatar · name · handle · Friends · bio · [Friends ▾] [Send a workout]
├── SHOWN BY {NAME}            (friends only, when anything is shown)
│   ├── new best tiles (≤ 4) · current block row · workout count row
│   └── "shown because" note
├── BETWEEN YOU                (B)
└── privacy line               (when nothing is shown)

You (your profile)
├── … header, rows, Highlights | Blocks | Workouts (B)
├── WHAT FRIENDS SEE           (new)
└── owner note
```

## 6. Screens

### 6.1 S1 Profile & privacy — "Shown to friends" (both clients; frame 7 plus frame 8's section)

**Purpose:** choose, per category, whether friends see it.

**Intro** (replaces `SETTINGS_COPY.privacyIntro`): "What other Overload users see: your username, and the name and bio you add here. Friends also see anything you choose to show them below."

**Order:** the shipped PROFILE fields and the search switch, then **SHOWN TO FRIENDS**, then WHO CAN SEND ME WORKOUTS, the shipped Save, then Blocked accounts. On the web the section is its own `LayeredCard` between the shipped form's search block and its sharing block; because the shipped form saves with one button and these rows save at once, the section is drawn outside the form's card on both clients, with its own section label, so nothing reads as waiting for Save (RD-C-25).

**Rows** (section label "SHOWN TO FRIENDS"):

| Row | Title | Description (exactly what a friend would see) |
|---|---|---|
| `recent_bests` (baseline) | New best sets | Lifts where you set a new best set in the 30 days before today. Lift names only, never weights or reps. |
| `current_block` (OD-C-3 b, default) | Current block week | Which week of your active block you're in, like "Week 3 of 6". Never its name, sessions or exercises. |
| `current_block` (OD-C-3 c only) | Current block | Its name, exactly as you typed it, and its week, like "Week 3 of 6". When you start a new block, its name shows instead. Never its sessions or exercises. |
| `workout_count` (OD-C-2) | Workout count | How many workouts you've finished, as one number. Today's workouts count from tomorrow. |

A row for a category the owner did not approve does not exist (spec RD-C-48). Counts and windows end at the owner's yesterday, so nothing logged today is ever shown (spec RD-C-51).

Each row: title, description, then the segmented control **Only me | Friends** (accessible name "{Title}, shown to"; values "Only me", "Friends"). Phone: the control is full width under the description. Desktop (≥ 1024): title and description left, the control 240 px on the right.

**Footer note** (shield-check icon): "**Only me until you change it.** Only your friends see what you turn on, never anyone else, and nothing beyond what each row says." Then a text link "See what friends see ›" → You, scrolled to What friends see.

**Behaviour:**

- Choosing a segment saves that one category at once (`PUT /me/visibility/{category}`, or the web action). The segment moves immediately; while the write is in flight that control is disabled and its label reads "Saving…" (`caption`, `textSecondary`) under the row; success shows "Saved" for 2 s (web `role="status"`; iPhone an accessibility announcement, light haptic). Failure moves the segment back and shows a destructive banner at the top of the section: "Couldn't save. Try again." (warning haptic).
- Two rows can be changed in quick succession; each is its own write. One row's writes never overtake each other: on the web the row's control is disabled until its save settles; on iPhone the row's mutations run in order under one mutation scope (spec RD-C-54).
- No confirmation dialog: the choice is limited to friends, says exactly what is shown, and reverses with one tap (RD-C-25).
- **Loading:** one row skeleton per built category in shape, the controls as `surfaceInset` bars.
- **Read failure** (`GET /me/visibility`): the section shows "Couldn't load what you show friends." with Retry, never a control in a guessed state (fail closed: nothing can be turned on from an unknown state).
- **No username:** the section still works (a friend needs your username to befriend you, so it matters only once you have friends); no extra line.

**Settings list row** (`p3s-settings-*`): unchanged. The subtitle stays the shipped `privacyLine` ("Hidden from search · Workouts from friends") (RD-C-26).

### 6.2 P1 A friend's profile — "Shown by {name}" (`p3s-friend-*`, layout from `p3s-friendOptIn-*`)

**When:** the relationship is Friends and the server's answer has at least one category. For every other relationship the section is never requested on iPhone and never rendered on the web (the server answers `{}` for them anyway).

**Layout,** after the two buttons and before BETWEEN YOU:

1. Section label "SHOWN BY {NAME}" (the display name as written, or `@username`; never shortened, B RD-B-21).
2. **New best sets** (when present): tiles, two columns on phone, four across on desktop, one column at accessibility sizes. Each tile: a caption line "{trophy} New best set" in `recordText`, then the lift name in `headline` (two lines, then truncated with the full name in the label). No number, no date. Under the tiles, `caption` `textSecondary`: "In the 30 days before today".
3. **Current block** (OD-C-3, when present): a row, layers tile, title "Week 4 of 6", subtitle "Current block". Under option (c) only: title the block name as typed, subtitle "Current block · week 4 of 6".
4. **Workout count** (OD-C-2, when present): a row, calendar-check tile, title "86 workouts" ("1 workout"), subtitle "Finished before today".
5. **The shown-because note** (eye icon): "**Shown because {Name} chose to show it to friends.** Nothing else about their training is shown."

Rows have no chevron and open nothing: the friend's exercise pages, block and workouts are theirs alone.

**Privacy line** (lock), shown only when the section is not: "**{Name}'s training stays private.** Friends see a name, username and bio, and only what each person chooses to show them." (Replaces B's "…Workouts, records, plans and gyms are never shown, even to friends.") It also stays on Requested and None states, where it is true of everyone.

**Loading** (friends only): the section label and two tile skeletons; Between you loads on its own.
**Error:** in the section's place, "Couldn't load what {Name} shows friends." with Retry. Never empty-looking, and Between you and the controls are unaffected.
**Unfriend or block from this screen:** the section disappears with the relationship change (the refetched answer is `{}` or not found).

### 6.3 Y1 Your profile — "What friends see" (`p3s-me-*` additions)

**Where:** after the Highlights · Blocks · Workouts panels, before the owner note (desktop ≥ 1024: in the side column above the owner note).

- Section label "WHAT FRIENDS SEE", trailing text link "Change" → Profile & privacy, scrolled to Shown to friends.
- **Something shown:** exactly the friend section of §6.2 (tiles, rows), rendered from `GET /me/showcase`, without the shown-because note.
- **Nothing shown** (every category Only me, or nothing to show): a `Note` (eye-off): "**Friends see your name, username and bio.** Nothing about your training is shown." with the link "Choose what friends see" → Profile & privacy.
- **Error:** "Couldn't load what friends see." Retry. Never the "nothing shown" note on a failure.
- **Owner note** (rewritten second half): "**Only you see Highlights, Blocks and Workouts.** What friends see is shown above." (desktop: "…shown here.")

### 6.4 Relationship states (B §6.9 with C's changes)

| State | C change |
|---|---|
| Friends | §6.2 section when something is shown; otherwise the new privacy line |
| Their request (incoming) | Note: "{Name} wants to be friends. Friends see only what you choose to show them." (was "Accepting shares nothing about your training.", which is no longer true once you show something). No section |
| Your request (outgoing) | New privacy line; no section (they are not your friend yet) |
| None | New privacy line; no section |
| You blocked them | Unchanged words. **Always** this state for an account you blocked, whatever it has done since (§6.5). No bio is shown in this state (RD-C-22) |
| Not found | Unchanged: missing, hidden, suspended, blocking, and a blocking-and-blocked account you did not block first |
| No friends yet | Body: "Friends can send each other workouts and blocks, and see only what each of you chooses to show." (was "…Training always stays private.") |

Copy never names another person's settings beyond what they chose to show you: the shown-because note appears only beside content the friend chose, and an off category is never mentioned.

### 6.5 The block and suspension fix (both clients; RD-C-22)

- An account you blocked opens as "You blocked this account." with Unblock, whether it has since blocked you back, been suspended, or changed its search setting. Blocked accounts and the profile always agree.
- The blocked state shows the display name and `@username` (as Blocked accounts already does) and **no bio**, in every case, so nothing on the screen differs between "they did nothing" and "they blocked you back" or "they were suspended".
- After you unblock, the shipped rules apply again: they are found only if they are findable, related to you, and have not blocked you; otherwise "We couldn't find that person." (the same answer as a hidden account).
- A deleted account disappears from Blocked accounts and reads not found, as today (its rows are gone with it; RD-C-23).

## 7. Navigation flows

- Settings → Profile & privacy → choose Friends on a row → "Saved" → "See what friends see" → You at What friends see.
- You → What friends see → Change → Profile & privacy at Shown to friends.
- Friends → a friend → Shown by {name} (read-only) → Between you → Send a workout (B).
- Blocked accounts → a person → "You blocked this account." → Unblock.

## 8. Interaction

**Loading:** skeletons in shape for the settings section, the friend section (friends only) and the You card; each loads on its own and none holds up the page.

**Errors** (plain words, Retry, never shown as empty):

| Read | Shown |
|---|---|
| `GET /me/visibility` | Settings section: "Couldn't load what you show friends." Retry; no control rendered |
| `PUT /me/visibility/{category}` | The segment returns to its stored value; banner "Couldn't save. Try again." |
| `GET /me/showcase` | You card: "Couldn't load what friends see." Retry |
| `GET /people/{u}/showcase` | Friend section: "Couldn't load what {Name} shows friends." Retry |

**Keyboard (web):** each segmented control is a `radiogroup` (arrow keys move and select, which saves; one Tab stop per row); the status line is `role="status"`; the friend tiles are static text, not focusable; links are reachable in order.

**Haptics (iPhone):** light on a successful save, warning on a failed one (shipped rules). Nothing on reading a friend's section.

## 9. Responsive behaviour

| Width | Profile & privacy | Friend section | You card |
|---|---|---|---|
| < 768 | Control full width under each row's text | Tiles 2 columns, rows full width | Under the tabs |
| 768–1023 | As phone, at 720 | As phone, at 720 | As phone, at 720 |
| ≥ 1024 | Text left, control 240 px right | In the Friends right pane: tiles 4 across | Side column, above the owner note |

At accessibility text sizes (iPhone) or 200 % zoom (web): tiles one column; the segmented control keeps both labels on one line each and grows in height.

## 10. Accessibility

- **Segmented control:** "New best sets, shown to: Only me, selected" / "Friends". After a save, "New best sets: shown to friends. Saved." is announced once (iPhone) or written to the status region (web).
- **New best tile:** one element: "New best set: Romanian Deadlift, in the 30 days before today". The trophy glyph is hidden.
- **Current block row** (OD-C-3): "Current block: week 4 of 6" (option c: "Current block: Strength Block 2, week 4 of 6"). **Workout count row** (OD-C-2): "86 workouts finished".
- **Notes:** `note` region (web); icon hidden; never announced on load (iPhone).
- **Targets:** each segment ≥ 44 high; links ≥ 44 hit area.
- **Reduce Motion:** the segment moves without the slide. **Reduce Transparency:** no glass in these sections. **Increase Contrast:** A6's derived palette; the selected segment's ring uses `edgeStrong` at the high-contrast value.

## 11. Privacy and data sensitivity

- Each category is read on the server for one viewer, after the server has checked, on that request, that the viewer and owner are active accepted friends with no block either way and that the owner chose Friends for it. Nothing is cached across requests or stored.
- A friend receives library lift names; and only for approved categories, a week number and a count. Custom exercise names are never shown, and by default neither is the block's name: both are free text that can name a gym or a person (RD-C-7, RD-C-50). If the owner chooses OD-C-3 (c), the row says the name is shown exactly as typed and that a new block's name replaces it.
- Each friend view is read through a read-only scope of the owner's rows, with the friendship checked before and after the read (spec RD-C-53, RD-C-59).
- No screen of yours learns another person's settings except by seeing what they chose to show you.
- The You preview reads your own settings and your own rows.
- First and last names never appear; gyms never appear; nothing is shown to the admin area.
- Your export includes your choices (in the profile section); deleting your account deletes them with your profile.

## 12. Both themes

Every surface is specified in light and dark through tokens. The preview draws each in both. Accent appears only on the shipped primary button and `recordText` on "New best set".

## 13. Component inventory

| Component | Web | iPhone | New or changed |
|---|---|---|---|
| `VisibilitySection` | `components/social/visibility-section.tsx` (client island, server action) | `social/VisibilitySection.tsx` | New |
| `VisibilityRow` | inside the section (on `SegmentedControl`) | inside the section (on `ui/SegmentedControl`) | New |
| `ShowcaseSection` | `components/profile/showcase-section.tsx` | `profile/ShowcaseSection.tsx` | New (used by the friend profile and the You card) |
| `ShowcaseTile` | inside `ShowcaseSection` | inside `ShowcaseSection` | New |
| `WhatFriendsSee` | `components/profile/what-friends-see.tsx` | `profile/WhatFriendsSee.tsx` | New |
| `PrivacyNote`, `RelationshipNote`, `OwnerNote` | `components/profile/notes.tsx` | `profile/Notes.tsx` | Words changed (§6.2–§6.4); `ShownBecauseNote` added |
| `PrivacyForm` | `components/social/privacy-form.tsx` | `social/MyProfileScreen.tsx` | Unchanged behaviour; the section is placed beside it |

**Icon map addition** (`packages/shared/src/design/icons.ts`): `shownToFriends` → Lucide `eye`, SF Symbol `eye` (the shown-because note and the You card). Everything else reuses mapped concepts (`newBestSet` trophy, `blocks` layers, `workouts` calendar-check, `ownerOnly` eye-off, `profilePrivacy` shield-check).

## 14. Visual acceptance and deviations from the boards

| Board | What C matches |
|---|---|
| `p3s-friend-*` | Header, avatar, name and handle line, bio, Friends ▾, Send a workout, BETWEEN YOU, the privacy note's placement |
| `p3s-settings-*` | Settings unchanged; the Profile & privacy row and subtitle |
| `p3s-states-*` 1–7 | Every state, with the word changes of §6.4 |
| `p3s-friendOptIn-*` (layout only) | The section label above two tiles and rows, the note under them |
| `p3s-states-*` frame 8 (layout only) | A "SHOW TO FRIENDS" section of rows in Profile & privacy with a footer note |

**Deviations (recorded):**

1. **No weights on a friend's best sets.** The board's tiles read "315 × 5", "225 × 3". §7.4 forbids per-set weights to friends; the tiles show the lift name and "New best set" only (RD-C-2, RD-C-7).
2. **Best sets are not picked per lift.** Frame 8's "Best sets · Pick which lifts" becomes "New best sets": the lifts with a new best in the 30 days before today, chosen by a fixed rule (RD-C-7). A per-lift picker would be a list of exercises the owner trains, which the rule avoids.
3. **"11 workouts · In the last 30 days" becomes the all-time count to yesterday** ("86 workouts · Finished before today"), only if OD-C-2 is approved; a rolling window would reveal when someone stopped training (RD-C-9, RD-C-51).
4. **"Meet Prep · Current block · week 3 of 8" becomes "Week 3 of 8 · Current block"**, only if OD-C-3 is approved; the name appears only under option (c) (RD-C-50).
5. **No "Proposed · opt-in" chip, no dashed border,** and the note reads "Shown because {Name} chose to show it to friends. Nothing else about their training is shown." (the board's "Each item is its own switch, off by default. Not built today." described the proposal, not the product).
6. **Switches become Only me | Friends segmented controls,** in OD-9's words, and they save at once (RD-C-25, RD-C-26).
7. **No Profile photo row** (frame 8): photos are not approved (OD-9).
8. **No glow on Send a workout** (OD-15), as in B.
9. **Names as written:** "Shown by Jordan Lee", never "Shown by Jordan" (B RD-B-21).

None changes an OD-2 detail.

## 15. Out of scope

Everything in pitch §4, and any category the owner does not approve at Gate 0: weights on bests, workout lists, archives, goals, friend counts or lists, Public, per-friend audiences, photos, feeds and notifications.

## 16. Plan placement and client scope

| Part | Capability | Client |
|---|---|---|
| Shown to friends settings | Free | Both |
| Shown by {name} on a friend's profile | Free | Both |
| What friends see on You | Free | Both |
| Block and suspension fix | Free | Server, both clients |

## 17. User guidance

- **Help** (`overload-help-content`):
  - new article `show-to-friends` ("Choose what friends see"), topic Friends and sharing, after `what-friends-can-see`: each built category and exactly what it shows, Only me by default, only friends, nothing beyond what each row says, how to check What friends see; deep links Profile & privacy and You;
  - `what-friends-can-see`: rewritten for the new rule ("Friends see your username, display name and bio, and only what you choose to show them under Shown to friends.");
  - `add-friends`: summary "…being friends shows them only what you choose.";
  - `your-profile`: the callout gains "What friends see shows exactly what your friends see.";
  - `profile-privacy`: a step for Shown to friends;
  - `what-overload-keeps`: "Friends see only your username, display name and bio, and anything you choose to show them, and a share sends only the copy you chose."
- **Tour** (`overload-onboarding`): no new step. The `friends` step body becomes "Find people by username and accept requests. Friends see only what you choose to show them."
- **Release note** (not significant): "Choose what friends see" — "In Profile & privacy you can now show friends the lifts where you set a new best set (names only){, the week of your current block}{ or your workout count}, one at a time. Everything starts at Only me, only friends see what you turn on, and nothing beyond what each row says. Your profile shows exactly what friends see." (The bracketed parts only for approved categories.)" B's provisional entry drops "Friends still never see your training." for "Friends see only what you choose to show them."

## 18. Mobile design

| Web | iPhone |
|---|---|
| `/settings/privacy`, section card beside the form | `more/profile-social`, a `GroupedList` section with header "SHOWN TO FRIENDS" and the footer note; segmented controls from `ui/SegmentedControl` |
| Server action per row, the row disabled while pending, `role="status"` | `useSetVisibility(category)` mutation with `scope: { id: "visibility-" + category }`, optimistic, announcement and haptic |
| Friend section rendered on the server | `useShowcase(username)` only when the relationship is friends; key `["showcase", username]`; invalidated by every relationship write and on focus |
| You card on the server | `useMyShowcase()`; key `["my-showcase"]`; invalidated by visibility writes and by the training writes that already mark `profile-summary` |
| Desktop side column | Under the tabs |

Every iPhone change is JavaScript: `eye` is a system SF Symbol; no token, font, native module or `app.config.ts` change. It ships by staging OTA on the current staging development build's runtime.
