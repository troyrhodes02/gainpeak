# GainPeak 2.0 phase F — Premium Experience, Motion & Final UI Refinement: design doc

**Status:** staging only. §2 (UX-06, the compact History week pager) is approved for implementation without a concept gate (brief §6) and is built in slice F1. The landing concepts (brief §4, Phase A) were previewed in slice F2 (§3); the owner approved a hybrid on 2026-12-17, built on the live landing in slice F3 (§5). §4 (reorder feedback, and the pager's disabled arrows matched to the other pagers) is the owner-approved slice F4 (2026-12-17).

**Inputs:** `pitch.md` (the owner brief; §6 UX-06, §7, §9, §10, §12), `CLAUDE.md`, `overload-design-system`, `overload-ui-design`, `overload-mobile-ui`, the phase E contracts (`../o2-e-gainpeak/design.md` §10.1 and spec RD-E-70, RD-E-73), and the governance design doc (`../o2-00-design-governance/design.md` §5 inventory, §6 icon map, §8 motion, §9 accessibility). The visual contract for §2 is this folder's `preview.tsx`; the controlling spec is `spec.md` (RD-F-*).

**Client scope:** web and iPhone. **Capability:** Free (History is Free; nothing here is gated).

---

## 1. What phase F changes

| Item | Scope | Gate |
|---|---|---|
| UX-06 History week pager | Web History → Workouts (phone web, the 380 px desktop list column, and the desktop detail page's list column) and iPhone History → Workouts | None (brief §6): slice F1 |
| Landing concepts A, B, C | Public landing page previews only (F2, retired by F3) | Owner concept selection (brief §4, §11 Phase 1): done 2026-12-17 |
| Landing hybrid (A + B's demo + C's glass header) | The live landing and the public pages' header | Approved 2026-12-17: slice F3 (§5) |
| Approved microinteractions | Selected app microinteractions | After the owner's selection only |
| Reorder feedback (iPhone settle; web announcement and focus) and the History pager's disabled arrows | iPhone Plan Builder session reorder; web Plan session reorder; History pager on both clients | Owner-approved 2026-12-17: slice F4 (§4) |

UX-04 (Today calendar selected-day spacing) and UX-05 (History segmented control light-mode selected state) are accepted and are not touched (brief §7).

---

## 2. UX-06 — the compact History week pager

### 2.1 Problem

History → Workouts shows one week at a time (RD-E-73). Under the week, a row of three text controls — **Earlier week**, **Back to this week**, **Later week** — moves it. On an iPhone this row is wordy and crowded (it wraps at 320 pt and at larger text sizes), and the week's own heading ("This week" / "Last week" / a range, with "Strength Block · Week 3 of 6" under it) repeats what the controls are about.

### 2.2 The design

One header replaces both the week's heading and the control row:

```
  ‹             Week 3 of 6              ›
          Dec 7 – 13 · Strength Block 2
                   This week                 ← only when another week is shown
```

- **Chevrons.** Previous week (left) and Next week (right) are 44 × 44 icon-only buttons with the icon map's `pagePrevious` / `pageNext` (Lucide `chevron-left` / `chevron-right`, SF `chevron.left` / `chevron.right`), in `textSecondary`, with the `surfaceRaised` press/hover wash and the shared focus ring — the same shape as the list pager's edges (RD-E-70). Disabled, they take `edgeStrong`, as every other pager (§2.3; RD-F-25 supersedes RD-F-14).
- **The centred label** (`historyWeekPagerLabel`, shared):

  | The week shown | Title (`sectionTitle`, 17/500) | Detail (`caption`, 13.5, `textSecondary`) |
  |---|---|---|
  | A week of the active block | **Week N of M** | `Dec 7 – 13 · Strength Block 2` |
  | Not in the active block, this week (no active block, or between blocks) | **This week** | `Dec 7 – 13 · Between blocks` (or the blocks it holds) |
  | Not in the active block, last week | **Last week** | `Nov 30 – Dec 6 · Hypertrophy Base` |
  | Not in the active block, any older week | **Nov 23 – 29** (with the year when it isn't this year's) | `Hypertrophy Base` / `Peaking Block, Hypertrophy Base` / `Between blocks` |

  The detail line always leads with the date range (unless the title already is the range), then the block context, and stays on **one line** (at the default text sizes): the dates never shorten, and a long block name ends in an ellipsis (RD-F-13). The block name therefore stays visible on every week (the old block line's information is kept), and its full words are always in the spoken phrase.
- **This week.** A compact text button (`accentText`, 14/500, 44 tall, pill wash on press/hover) centred under the label, shown only when another week is shown. Its spoken name is **Back to this week** (the visible words are inside it, so label-in-name holds).
- **No layout jump of the chevrons.** The chevrons are centred on the label; the This week line sits below the row, so moving between weeks never moves a chevron under the finger.

### 2.3 States

| State | Previous week | Next week | This week | Label |
|---|---|---|---|---|
| This week (the default) | Enabled (unless it is the earliest week) | **Disabled** (History looks back; the plan's coming weeks are on Plan and the calendar, as today) | Hidden | Week N of M / This week |
| A past week | Enabled | Enabled | Shown | Week N of M / Last week / range |
| The earliest week (the week of the earliest logged workout or cardio, or of the active block's start if that is earlier) | **Disabled** | Enabled | Shown | as above |
| Only one week exists | Disabled | Disabled | Hidden | as above |
| iPhone, the next week loading | Held disabled | Held disabled | Held disabled | The week it showed, rows a skeleton |
| Load failed (iPhone) | — the existing LoadErrorState with Try again and **Back to this week** (unchanged) | | | |

**Disabled** is shown, never hidden: the chevron stays in place in `edgeStrong` (never by opacity), non-interactive, `aria-disabled="true"` on the web (a `span` with `role="link"`, as the list pager) and `accessibilityState.disabled` on iPhone — the same token and treatment as the web `Pagination` and iPhone `ui/Pager` disabled edges. F1 first used `inputEdge` here (RD-F-14, for visibility on the light canvas); the owner chose consistency with the other pagers in F4 (RD-F-25), so the History pager's disabled arrows now look exactly like every other pager's. Behaviour is unchanged.

### 2.4 Behaviour (unchanged paging)

- The paging logic and the data query are exactly as shipped (RD-E-73): the server page computes the previous, next and this-week hrefs from `getHistoryWeek`'s `prevWeekStart` / `nextWeekStart` / `isThisWeek`; the iPhone sets its `week` route param and reads `GET /history?week=`. One week replaces another; nothing accumulates (PAG-01). No scrolling or Load more.
- **Block boundaries.** The label follows the server's `view`: inside the active block it is Week N of M; a week the active block doesn't cover reads as This week / Last week / its range over the blocks whose work it holds, or Between blocks. Moving across a boundary simply changes the label's form.
- **No active block / no scheduled week.** The label never invents a week number: with no active block every week reads by date and block names, and a week with nothing logged says Between blocks over "Nothing logged this week." (the existing empty line).
- **Paging state survives opening a workout.** Web: the week is the URL's `?week=`, and a workout opened from the week returns to `/history?week=<its date>` (unchanged). iPhone: the week is screen state mirrored to the `week` route param, and the History screen stays mounted under the pushed workout, so Back returns to the same week (unchanged; covered by tests).

### 2.5 Accessibility

- **Names:** Previous week, Next week, Back to this week. The navigation landmark is still named **Weeks** (web); the label sits inside it, between the chevrons, as one `44 | label | 44` row (RD-F-12).
- **Heading:** the title is the week section's heading. Its accessible name is the whole phrase, e.g. "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2" — the relative words This week / Last week are always spoken even when the title is Week N of M. Web: the `h2` holds the visible title hidden from screen readers plus the phrase in an `sr-only` span, the detail line is hidden from them too, and the section is `aria-labelledby` the `h2`, so nothing is read twice. iPhone: one `header` element whose label is the phrase.
- **Announcing the new week.** Web: the label is a polite, atomic live region (it reads the phrase); the pager is not remounted between weeks, so after a chevron the new week is read while focus stays on the chevron. iPhone: VoiceOver focus stays on the pressed chevron (the week view stays mounted while the next week loads), and the new week's phrase is announced once it is shown (`announce`, queued), as the list pager does. Nothing is announced for the first week shown.
- **Focus when its control goes away (RD-F-15).** This week disappears once this week shows, and a chevron that reaches its bound stops being a link. Web: the `h2` is `tabIndex={-1}`, and when a pager link moved the week and focus fell to the page, focus moves to the heading. iPhone: after This week, VoiceOver focus moves to the header (which reads the phrase, so it is not announced as well); a chevron at its bound stays mounted, so focus stays on it.
- **Haptics (iPhone):** the selection haptic on a move (design system: paging). Nothing else.
- **Keyboard (web):** Tab reaches Previous, Next, then This week; disabled chevrons are not in the tab order. Focus shows the shared ring.

### 2.6 Narrow widths and text size

- **320 px / iPhone SE:** the row is `44 | label | 44` with 4 px gaps; the label column is about 190 px. The title fits on one line in every form (the longest is a cross-year range, "Dec 29, 2025 – Jan 4", which may balance onto two lines). The detail line stays on **one** line: "Nov 30 – Dec 6 · Strength Bl…" — the range whole, the block context ending in an ellipsis; its full words stay in the heading's spoken phrase (and the web's `title`). Nothing else shares the row, so nothing crowds.
- **Dynamic Type (iPhone):** at the accessibility text sizes (≥ 1.35×) the title and the detail may each take up to three lines, so the larger text is not cut short; the chevrons stay 44 × 44 and keep their place. This week is a single short word pair on its own line.
- **Desktop:** the pager sits at the top of the 380 px list column (the same layout as phone width, by design).

### 2.7 Motion and materials

No new animation. The label changes in place; there is no crossfade (a crossfade would delay reading the new week for no gain). Reduce Motion and Reduce Transparency therefore change nothing. No glass, no glow (OD-15): the pager sits on the canvas, outside the week's card.

### 2.8 Mobile design (iPhone)

- **Place:** History tab → Workouts segment, directly under the segmented control, above the week's card; pushed workout detail returns to it.
- **Components:** `WeekPager` (`apps/mobile/src/history/WeekPager.tsx`) — two `Pressable` chevrons drawn exactly as `ui/Pager`'s edges, the label `View` (`accessible`, `accessibilityRole="header"`), and the shared `Button` `text` variant for This week. SF Symbols from the icon map. Tokens only.
- **Difference from the web:** none in layout; the iPhone announces through `announce()` (iOS ignores live regions) and gives the selection haptic.

### 2.9 Components and inventory

`WeekPager` (web `components/history/week-pager.tsx`, iPhone `history/WeekPager.tsx`) joins the History components; it reuses the list pager's chevron shape and its `edgeStrong` disabled colour (RD-F-25) and adds no token and no icon. It is drawn in the web design-system gallery (four states) for the screenshot baselines.

### 2.10 User guidance

- Help: `history-week-and-calendar` (id unchanged, RD-E-128) describes the arrows, the Week N of M label and This week instead of Earlier week / Later week; `lastReviewed` bumped.
- Tour: no change — the History tour steps point at the week's first finished row, not at the controls.
- What's New: no entry in F1; phase F's release note is written with the approved landing work at closeout.

---

## 3. Landing concepts (Phase A) — separate slice

The three interactive landing concepts (Cinematic Flow, Interactive Product Story, Glass & Depth; brief §4) are documented in `concepts.md` (added by the F2 concept slice, PR #547). They are previews only and sit behind the owner's concept-selection gate (brief §4 "Approval gate", §11 Phase 1). The accepted staging landing page is not replaced until the owner selects a concept. Nothing in F1 touches landing or marketing code.

---

## 4. Slice F4 — reorder feedback and the pager's disabled arrows

Owner decisions (2026-12-17): subtle settling feedback for the iPhone Plan Builder's exercise reorder; web reorder accessibility with position announcements and stable keyboard focus; the History week pager's disabled arrows match the other pagers, behaviour unchanged. **Not built yet, by the owner's choice:** workout set-ring animations, number odometers and sliding tab indicators (RD-F-27). **Client scope:** web and iPhone. **Capability:** Free (the plan builder and History are Free).

### 4.1 iPhone — the reorder settles

Plan → a session → **Reorder** keeps its explicit Move up / Move down buttons (no drag, spec D52). Today a press swaps the two rows instantly. With F4 the rows that change place **slide to their new places over 200 ms** (`motion.standard`) with an ease-in-ease-out curve: a React Native `LayoutAnimation`, update only, configured just before the new order is applied (RD-F-17). It is the whole effect: no scale, no bounce, no tint, no new dependency. The save is sent in the same tick, never after the animation; the selection haptic, VoiceOver's "Back Squat, position 2 of 3" and the row's Move up / Move down accessibility actions are exactly as before.

- **Reduce Motion on:** the rows change place instantly, as before F4 (RD-F-18). Haptic and VoiceOver unchanged.
- **The order is refused (409) or the save fails:** the rows settle back the same way (the same 200 ms slide; instant under Reduce Motion), with the warning haptic and the existing note (RD-F-19).

### 4.2 Web — position announcements and stable focus

Plan → a session → **Reorder** keeps its Move up / Move down icon buttons and its ordering rules. Two things change, both for keyboard and screen-reader users (RD-F-21–RD-F-24):

- **Announcement.** Once the move is confirmed and the refreshed list is shown, a polite status region (visually hidden) says "Back Squat, position 2 of 3" — the iPhone's words, from one shared helper. The position is read from the server's refreshed order, never guessed. A failed move keeps its existing error toast and announces nothing.
- **Focus.** Focus stays on the arrow the lifter pressed. When that arrow is now disabled — the row reached the top (Move up) or the bottom (Move down) — focus moves to the row's other arrow, so it never falls to the page. After a failure focus returns to the pressed arrow.
- **No visual change.** No tint on the moved row (RD-F-24); the visible list, the arrows and their disabled states look exactly as before.

### 4.3 History week pager — disabled arrows

On both clients, a disabled Previous week / Next week chevron uses `edgeStrong`, the token and treatment of the web `Pagination` and iPhone `ui/Pager` disabled edges (RD-F-25, superseding RD-F-14's `inputEdge`). Shown in place, never hidden, never faded by opacity; `aria-disabled` / `accessibilityState.disabled`; not focusable on the web. Paging, the label, This week and the focus rules (RD-F-15) are unchanged. `preview.tsx` is updated to match.

### 4.4 Accessibility and motion

- The iPhone settle is the only new motion. It is 200 ms, update-only, never delays an action, and has a Reduce Motion alternative (instant). No glass, no glow (OD-15).
- The web adds no motion. The announcement is a `role="status"` polite region rendered only in Reorder mode; focus never lands on the body (WCAG 2.4.3).
- Both clients speak the same phrase for a move: "<Exercise>, position n of m".

### 4.5 User guidance

- Help: no article describes the reorder buttons or the pager's colour; `build-a-block-on-iphone`'s "Add exercises in your order" still holds. No change (RD-F-26).
- Tour: no step — nothing new to find.
- What's New: no entry in F4; phase F's release note is written at closeout with the landing work (RD-F-11).

---

## 5. The landing hybrid (slice F3)

**Owner decision, 2026-12-17:** Cinematic Flow (A) as the foundation, B's interactive Progress / Hold / Deload demonstration in The call, and C's floating glass header as the only significant glass. Omit B's scroll-progress line, C's screenshot carousel and C's tilted hero. Keep the landing's structure, wording, real screenshots, the GainPeak palette and the Round 3 Balanced identity. Mobile performance, scrolling, readability and accessibility are strict quality gates; if the demo is too tall on phones, streamline it without removing what it does. The record of the three concepts stays in `concepts.md` and `assets/concepts/`.

**Client scope:** web (the public pages). **Capability:** none: public pages; the demo says "Logging is free. The call is Pro." in the landing's own words.

### 5.1 Structure (unchanged)

The order, sections, words (`lib/marketing/copy.ts`), Help links, captures, photo-band placements and alt text, calls to action and closed-signup behaviour are exactly the accepted landing's: hero, today, call, effort, log, gyms, friends, help, boundary, plans, platforms, get-started. Nothing new is claimed.

### 5.2 The header: a floating glass capsule (all public pages)

| Property | Value |
|---|---|
| Shape | A `rounded-full` capsule inset 12 px from the edges and the top (16 px from 768 px), max 1200 px, 52 px tall, `layered-float` hairline. The header's own box is transparent and passes clicks through around the capsule |
| Material | The `glass` utility: `glassSolid` under Reduce Transparency and without blur support. Forced colours: a `Canvas` surface with a `CanvasText` border and no blur (`marketing.css`) |
| Contents | As before: the lockup, Pricing · Help · Changelog from 768 px, the server-resolved actions. Below 390 px the mark stands alone, so the lockup and both actions fit from 320 px |
| Where | Every public page (landing, pricing, changelog, help, privacy): one shared frame. On the landing the hero's wash runs up behind it; elsewhere the page starts below it |

Over the plain canvas the capsule reads as nearly solid; it shows translucency where captures and photographs pass under it. It is the only glass on the public pages.

### 5.3 Sections as layered sheets (A)

- After the hero, each section is a sheet that overlaps the one above by its own radius: 40 px curve and overlap on phones, 64 px from 768 px (larger than every radius token, so one documented constant, RD-F-45), a 1 px `edge` hairline along the curve, alternating `surface` and `canvas` (today surface, call canvas, log canvas, gyms surface, friends canvas, help surface, plans canvas, platforms surface).
- The three photo bands are dark sheets with the same curve; the next sheet curves back over the bottom of each photograph (extra bottom room from 768 px). The scrims, the phone photo zone, the text-safe area and the contrast measurements are unchanged.
- Layout, not animation: the curves hold under Reduce Motion and cost nothing on slow phones.

### 5.4 Motion

| What | How | Without JS | Reduce Motion |
|---|---|---|---|
| Hero | None: the label, headline, lead, actions and Today capture paint at once, so nothing delays the largest paint on a phone (RD-F-44) | Static | None |
| Section reveals (below the hero) | One IntersectionObserver (`LandingMotion`): words fade and rise 12 px, captures rise 20 px, 70 ms stagger, once. Anything on screen or above it when the script arms is shown first; keyboard focus inside a hidden element shows it at once | Nothing is hidden (the hidden state needs `data-armed`, which only the script sets). Print never hides (the rule is screen-only) | Never armed |
| Photographs | Each band's photograph eases from 1.06 to 1 as it crosses the screen (scroll timeline) | Static | None |
| Demo | After a switch (never on first render) the marks and the result settle (≤ 200 ms) | Switches instantly | Switches instantly |

Transform and opacity only, nothing loops, no scroll-jacking, no pinning. No public page scrolls sideways (`overflow-x: clip` on the landing root and on the public frame's root, RD-F-46). A focused element scrolled into view stops 80 px from the top, clear of the sticky capsule (RD-F-47). This replaces the accepted landing's 8 px `Reveal` (D RD-D-98) on the landing, which hid content until hydration.

### 5.5 The call: the progression demo (B, streamlined)

- The section's words, then the demo in a card, then the Exercise capture (desktop form from 1024 px, phone form below, as before). From 1024 px the capture sits left of the words and the demo spans the full width under them; on phones the order is words, demo, capture.
- The demo (LANDING-02, `concepts.md` §5): Barbell Bench Press, 3 sets of 6–8, three sample histories, labelled "Example — sample numbers, not your data", the Pro chip and the Plans title. Verdicts are the real engine's, computed on the server.
- **Picker:** the native radio group styled as the solid segmented control (not glass; `field` and `md` radii). Hints show from 1024 px and are exactly true of each sample in the engine's terms: "All sets at the top, twice", "At the top last time only", "A set below the range, twice".
- **Below 1024 px:** one result card (the tag or "Hold", the action, the reason, and on Progress the trend-check line), with the logged sets behind **Show the sets** (a disclosure whose chevron turns; open or closed, it stays that way across scenarios, RD-F-48).
- **From 1024 px:** the three steps side by side: 1 · Logged sets, 2 · The call, 3 · Next time.
- **Read marks:** the two sessions the call reads are raised; on Progress the earlier session the e1RM trend check reads is dashed; each row says which to screen readers.
- **No rolling number.** The owner deferred number odometers with the microinteractions, so the action changes in place.
- **Script:** only the announcement (a polite live region, on a switch) and the settle marker. The demo works with JavaScript off through `:has(input:checked)`; without `:has` all three scenarios are listed.
- **Forced colours:** the marks keep a solid or dashed border; the checked option keeps a `Highlight` outline.

### 5.6 Concept previews retired

`/design-system/landing/**` and the concept-only code are removed. The design-system gallery keeps its gate (`lib/env/preview-routes.ts`).

### 5.7 User guidance

No tour step (the tour is in the app). The What's New entry for phase F is written at the phase closeout. No Help article changes: the landing's Help links are unchanged.

