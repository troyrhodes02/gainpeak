# GainPeak 2.0 phase F — spec (slice F1: UX-06, the compact History week pager; slice F4: reorder feedback and the pager's disabled arrows; slice F3: the landing hybrid)

**Status:** slice F1 on `staging` only. **Client scope:** web and iPhone. **Capability:** Free (History). **Inputs:** `pitch.md` §6, §7, §9, §10, §12; `design.md` §2; `preview.tsx` (the visual contract); phase E spec RD-E-70 (the list pager) and RD-E-73 (one week at a time). The landing concepts (Phase A) were previewed in slice F2 (`concepts.md`); the owner's hybrid is specified for slice F3 in §F3 below (RD-F-30 on). Slice F4 (owner-approved 2026-12-17) is specified in §8, with its decisions RD-F-17–RD-F-27; RD-F-25 supersedes RD-F-14.

## 1. Summary

Replace History → Workouts' week heading and its three text controls (Earlier week · Back to this week · Later week) with one compact pager — `‹ Week 3 of 6 ›`, the date range and block under the label, and a small **This week** when another week is shown — on the web and on iPhone. Paging behaviour, the History week query, the mobile API and every route stay exactly as shipped.

## 2. Non-changes (binding)

- `getHistoryWeek`, `historyFrame`, `GET /api/mobile/v1/history`, `HistoryWeekDto` and every other contract: unchanged. No migration, no schema, no API, no new dependency, no token, no icon, no native module (the Expo fingerprint must not change).
- Paging semantics (RD-E-73): one week replaces another (`?week=` on the web; the `week` route param and `GET /history?week=` on iPhone); Next stops at this week; Previous stops at the earliest week (`prevWeekStart === null`). No scroll paging, no Load more.
- UX-04 (Today's selected day) and UX-05 (History's segmented control) are not touched.
- iPhone `PlanScreen`'s own "Back to this week" (Plan's week view) is out of scope (RD-F-8).

## 3. Shared (`packages/shared`)

`src/progression/logged-exercise-list.ts`:

- `HISTORY_WEEK_PAGER_COPY = { label: "Weeks", previousWeek: "Previous week", nextWeek: "Next week", thisWeek: "This week", backToThisWeek: "Back to this week" }`.
- `historyWeekPagerLabel(week, todayIso): { title, detail, range, context, spoken }` (pure; `range` and `context` are the detail's two parts, `range` null when the title already is the range — RD-F-13):
  - `view.kind === "active"`: title `Week N of M`; detail `<range> · <blockName>`; spoken `title, [This week | Last week,] range, blockName`.
  - otherwise: title `This week` / `Last week` / `<range>`; detail `[range · ]<block names joined by ", " | Between blocks>` (the range only when the title is relative); spoken the same parts joined by ", ".
  - `range` is `shortWeekRange` (`Dec 7 – 13`, `Nov 30 – Dec 6`, `Dec 29, 2025 – Jan 4`). `historyWeekLabel` and `historyBlockLine` stay exported (unchanged).

`src/history/workout-filter.ts`: `WORKOUT_ARCHIVE_COPY.earlierWeek` and `.laterWeek` are removed (no remaining caller); `backToThisWeek` stays for the iPhone load-error action.

`src/help/articles/goals.ts`: `history-week-and-calendar` (id unchanged) describes the arrows, the week-of-block label and This week; one question phrasing added; `lastReviewed` 2026-12-17. No typed numbers (the help validator refuses them).

## 4. Web (`apps/web`)

- New `src/components/history/week-pager.tsx` (a client component) → `WeekPager({ label, headingId, previousHref, nextHref, thisWeekHref })`:
  - `<nav aria-label="Weeks">` holding one row (`data-week-pager-row`, `grid-cols-[2.75rem_minmax(0,1fr)_2.75rem]`) whose three direct children are Previous, the label block and Next, then This week centred under the row — RD-F-12. No subgrid.
  - Chevron enabled: `next/link` with `aria-label` (Previous week / Next week), `rel="prev" | "next"`, 44 × 44, `text-text-secondary hover:bg-surface-raised hover:text-foreground`, the shared focus ring, Lucide `ChevronLeft` / `ChevronRight` 22 px at 1.75 stroke. Disabled: `<span role="link" aria-disabled="true" aria-label=…>` with `text-edge-strong` (RD-F-25, superseding RD-F-14's `text-input-edge`), no href, not focusable (RD-E-70's form).
  - The label block is `aria-live="polite" aria-atomic="true"`. The title is `<h2 id={headingId} tabIndex={-1}>` (17/22, 500, `text-balance`, tabular) holding `<span aria-hidden>{title}</span><span class="sr-only">{spoken}</span>` (RD-F-2). The detail is an `aria-hidden` `<p>` on one line (`flex justify-center whitespace-nowrap`): the range `shrink-0`, a `·` `shrink-0`, the context `min-w-0 truncate`; `title` = the full detail (RD-F-13).
  - This week: `next/link` to `thisWeekHref`, `aria-label="Back to this week"`, visible "This week", `min-h-11 px-3 rounded-full text-[14px] font-medium text-accent-text hover:bg-accent-soft`, centred under the row; absent when `thisWeekHref` is null.
  - Focus (RD-F-15): a click on a pager link (capture on the `nav`) marks a move; when the next week's label renders and `document.activeElement` is the body (the control went away), the `h2` is focused.
- `src/components/history/history-weeks.tsx`: `WeekBrowser` keeps its props (`earlierHref`, `laterHref`, `thisWeekHref` — the server pages are unchanged apart from comments) and renders `<section aria-labelledby="history-week-heading">` with `WeekPager` then `WeekSection` (now the rows and the empty line only). Not keyed by week, so the pager (and focus) survives a week change.
- Gallery: `src/app/design-system/history-pager-gallery.tsx` draws four states through the shipped `WeekPager` and the shared label (mid-block; this week at the earliest week, both disabled; an older week with This week; outside any block at the earliest week). The screenshot baselines are regenerated by the parent run from the Vercel preview, not in this slice's commit.

## 5. iPhone (`apps/mobile`)

- New `src/history/WeekPager.tsx` → `WeekPager({ label, onPrevious, onNext, onThisWeek, busy })`:
  - Two 44 × 44 `Pressable` chevrons drawn as `ui/Pager`'s edges (SF `chevron.left` / `chevron.right` from the icon map, `textSecondary`, `surfaceRaised` press), disabled in `edgeStrong` like them (RD-F-25, superseding RD-F-14), `accessibilityLabel` Previous week / Next week, `accessibilityState.disabled` when the handler is null or `busy`.
  - The label `View` is `accessible`, `accessibilityRole="header"`, `accessibilityLabel={label.spoken}`; the title `sectionTitle`, `numberOfLines` 2 (3 at `useLargeText()`). The detail at the default sizes is one row (`history-week-detail`): the range `Text` (1 line), a `·`, and the context `Text` (`numberOfLines={1}`, tail ellipsis, `flexShrink: 1`) — RD-F-13; at `useLargeText()` it is one `caption` `Text` of the whole detail, `numberOfLines={3}`.
  - This week: the shared `Button` (`variant="text"`, `size="md"`), label "This week", `accessibilityLabel="Back to this week"`, disabled while `busy`.
  - A move: `haptic.selection()` then the handler. The new week's `spoken` is announced with `announce()` when it changes (never for the first week shown) — except after This week, when `AccessibilityInfo.sendAccessibilityEvent(header, "focus")` moves VoiceOver to the header instead (which reads it; no announcement as well) — RD-F-15.
- `src/history/HistoryScreen.tsx` (`HistoryListScreen`): while the next week loads (`head.isPlaceholderData && !head.isError`), the screen renders from the placeholder week with `busy` set, so the pager stays mounted and VoiceOver focus stays on the chevron; `WeekSection` (now rows only) shows its own skeleton. `later` is `undefined` (Next disabled) at this week or when `nextWeekStart` is null, as before. The error states are unchanged.

## 6. Tests

| Where | What |
|---|---|
| `apps/web/tests/unit/logged-exercise-list.test.ts` | `historyWeekPagerLabel` for an active week (this, last, older), outside the active block (this week between blocks, last week of another block, a cross-year week over two blocks); the pager words |
| `apps/web/tests/unit/history-layered-ui.test.tsx` | Chevrons and This week are links with the right names and hrefs; Next disabled at this week (span, `role="link"`, `aria-disabled`, no href, not focusable, `text-edge-strong`, RD-F-25); Previous disabled at the earliest week; the label is the section's `h2` (`tabIndex=-1`), between the chevrons inside the `Weeks` landmark, whose name is the spoken phrase (visible title and detail `aria-hidden`), in a polite atomic region; the one-line detail (range `shrink-0`, block `truncate`); a block-boundary week; a between-blocks week; no Earlier/Later words, no button; **focus:** re-rendering with a new week keeps the pager node and the focused chevron; This week and a chevron reaching its bound move focus to the heading; a week change not from the pager never takes focus; **visual order:** one row whose direct children are Previous, the label (with the `h2`) and Next, in that DOM order, no subgrid, with This week under the row |
| `apps/mobile/tests/history-week-pager.test.tsx` | Light and dark: labels and header phrase; disabled (shown, not hidden) at both bounds; chevron icon colours `textSecondary` enabled and `edgeStrong` disabled (RD-F-25); This week only off this week; the selection haptic and the spoken new week; This week moves VoiceOver focus to the header without an announcement; busy holds every control; one-line detail at default text, title and detail up to three lines at large text |
| `apps/mobile/tests/history.test.tsx` | This week's header and disabled Next; Previous → the earlier week replaces this one, the route keeps `week`, Previous disabled at the earliest week, Next and Back to this week return; an earlier block's week (boundary); a between-blocks week; the pager instance (and focus) survives a loading week; the load-error path keeps Back to this week |
| Help | `help-catalog` validator passes with the rewritten article |

## 7. Acceptance

1. History → Workouts on the web (390, 768, 1024, 1440; light and dark) and on iPhone shows `‹ label ›` with the range and block under it; no Earlier week / Later week / Back to this week row remains.
2. At this week Next is shown disabled; at the earliest week Previous is shown disabled; both are dimmed by token (`edgeStrong`, as every other pager — RD-F-25), not hidden, and do nothing.
3. This week appears only off this week and returns to it; its spoken name is Back to this week.
4. Paging, the URL (`?week=`), the iPhone `week` param, and returning from an opened workout behave as before.
5. At 320 px / iPhone SE the detail stays on one line (the dates whole, the block name shortened); at the largest iPhone text sizes title and detail may take three lines; the chevrons keep their place.
6. VoiceOver / screen readers hear Previous week, Next week, Back to this week, and the whole new week phrase after a move; focus is never lost to the page when the pressed control goes away.
7. The Expo fingerprint is unchanged (JS only, by OTA).

## 8. Slice F4 — reorder feedback and the pager's disabled arrows

**Client scope:** web and iPhone. **Capability:** Free. **Inputs:** the owner's F4 decisions (2026-12-17), `design.md` §4, `preview.tsx` (the History pager's disabled colour), A4b spec RD-3 / RD-27 and D52 (explicit buttons, no drag), `overload-design-system` motion and accessibility.

### 8.1 Non-changes (binding)

- Ordering semantics: the iPhone sends the whole new order (`PUT …/exercises/order`, A4b RD-3) and a 409 loads the latest order; the web calls `moveSessionExerciseAction({ sessionExerciseId, direction })`. Both unchanged, and so are every API, contract, schema and route.
- No new dependency, no Reanimated, no drag, no physics (D52), no native module, no token, no icon. The Expo fingerprint stays `7ab2a82b…`.
- The iPhone's selection haptic, VoiceOver announcement and Move up / Move down accessibility actions are unchanged; the web's error toast is unchanged.
- Not built (owner): workout set-ring animations, number odometers, sliding tab indicators (RD-F-27).

### 8.2 Shared

`src/plan/order.ts`: `reorderPositionLabel(exerciseName, position, total)` → `"<Exercise>, position n of m"` (`position` from 1). The iPhone's announcement (previously built inline) and the web's status line both use it (RD-F-21).

### 8.3 iPhone (`apps/mobile/src/plan/SessionScreen.tsx`)

- `settleNextLayout(reduceMotion)` (exported): returns at once under Reduce Motion; otherwise `LayoutAnimation.configureNext({ duration: motion.standard.durationMs, update: { type: LayoutAnimation.Types.easeInEaseOut } })` (RD-F-17).
- `move()` calls it immediately before `setLocal(next)`; the haptic, `announceForAccessibility(reorderPositionLabel(…))` and `reorder.mutateAsync(…)` follow in the same tick, so the save is never delayed.
- The failure path (409 and any other error) calls it immediately before `setLocal(null)`, after `haptic.warning()` (RD-F-19).
- `reduceMotion` comes from `useReduceMotion()` (`ui/useReduceMotion.ts`), as `today/InvitationCard.tsx` does (RD-F-18).

### 8.4 Web (`apps/web/src/components/plan/planned-exercise-list.tsx`)

- A visually hidden `<p role="status" aria-live="polite" class="sr-only">` holds the announcement. It is always mounted (a live region present before its words is announced reliably), and the Reorder / Done toggle empties it and forgets any pending move, so reopening Reorder never shows stale words (RD-F-22; review of #548).
- `move()` clears the announcement (so identical words are spoken again), records `{ id, direction, from, ok: null }` in a ref (`from` = the row's index before the move), and runs the action in the transition; when it answers it records `ok`. A refused result keeps its error toast. A request that rejects outright (offline) is caught and treated as refused, with the action's own words as the toast ("Couldn't reorder. Nothing changed."), instead of reaching the error page (RD-F-23).
- An effect on `[isPending, exercises]` runs once the transition is over. A confirmed move whose row is still at `from` waits for the refreshed list (a refresh that commits separately). Then, on success, it sets the announcement from the refreshed `exercises` (`reorderPositionLabel(name, index + 1, length)`); on failure it sets nothing. Focus goes back only when `document.activeElement` is the body or inside the `<ol>` (a lifter who moved on is not pulled back): to the pressed arrow (`[data-move="<id>-<direction>"]`) or, when that arrow is disabled, the row's other arrow (RD-F-23). It replaces the previous `requestAnimationFrame` focus, which could focus a disabled arrow and leave focus on the body.
- No moved-row tint (RD-F-24).

### 8.5 History week pager

Web `week-pager.tsx`: the disabled chevron's class is `text-edge-strong` (was `text-input-edge`). iPhone `WeekPager.tsx`: the disabled icon's colour is `colors.edgeStrong` (was `colors.inputEdge`). `preview.tsx` is updated. Behaviour unchanged (RD-F-25). The screenshot baselines that show a disabled History chevron are not regenerated in this slice's commit (coordinator instruction); they are refreshed by the parent run.

### 8.6 Tests

| Where | What |
|---|---|
| `apps/mobile/tests/reorder-settle.test.tsx` | Reduce Motion off: `LayoutAnimation.configureNext` once with `{ duration: 200, update: easeInEaseOut }` and only `duration` / `update`; the same whole order is sent; one selection haptic; "Back Squat, position 2 of 3" spoken. Reduce Motion on: no `configureNext`, same order, haptic and words. A 409 settles back (a second identical call) with the warning haptic; a failure under Reduce Motion reverts with no call. The VoiceOver `moveUp` action still moves, settles and speaks |
| `apps/mobile/tests/plan-builder.test.tsx` | Unchanged reorder tests (whole order once, 409 note, lost answer) still pass |
| `apps/web/tests/unit/planned-exercise-list-reorder.test.tsx` | A confirmed move announces "Back Squat, position 2 of 3" in a polite `sr-only` status and keeps focus on the arrow; reaching the bottom moves focus to Move up; reaching the top moves focus to Move down; a failed move shows the toast, announces nothing, focus back on the arrow; a second move replaces the words; the action gets the id and direction; the region is empty while the next move is pending; Done then Reorder leaves an empty region; a refresh from elsewhere neither announces nor takes focus; focus moved away during the save is not pulled back; a confirmed move waits for the refreshed list; a rejected request toasts, announces nothing, restores focus and leaves nothing armed |
| `apps/web/tests/unit/history-layered-ui.test.tsx` | Disabled chevrons are `text-edge-strong`, not `text-input-edge` |
| `apps/mobile/tests/history-week-pager.test.tsx` | Light and dark: the disabled chevron icon is `edgeStrong`, not `inputEdge`; enabled stays `textSecondary` |

### 8.7 Acceptance

1. iPhone, Reduce Motion off: a Move up / Move down press slides the two rows to their places in about 200 ms; the save, haptic and VoiceOver phrase happen at once, as before.
2. iPhone, Reduce Motion on: rows change place instantly; haptic and phrase as before.
3. iPhone, a 409 or failed save: the rows slide back (instantly under Reduce Motion) with the existing note.
4. Web, keyboard: after a confirmed move a screen reader says "<Exercise>, position n of m"; focus stays on the pressed arrow, or on the row's other arrow at the top or bottom; never on the page. A failure shows the existing toast and says nothing.
5. History pager: a disabled chevron looks exactly like a disabled edge of the other pagers in light and dark; paging unchanged.

## F3. The landing hybrid (owner decision 2026-12-17)

**Client scope:** web, public pages only. **Capability:** none (public). **Inputs:** the owner's decision (quoted in `design.md` §5 and `concepts.md`), `design.md` §5, `concepts.md` §2 (A), §3 (B), §5 (LANDING-02), the F2 review fixes, and the accepted D and E7 landing contracts. The preview for F3 is the F2 concept code itself (A and B's call section), reviewed and approved by the owner; no new `preview.tsx`.

### F3.1 Non-changes (binding)

- Copy, claims, Help links, captures, the photo bands' files, scrims, positions and alt text, the CTA matrix (`resolveCta`), closed mode, the section order and the h1/h2 structure: unchanged.
- No new dependency, token, icon, route, API, migration or environment variable. `globals.css` is untouched. The signed-in app is untouched.
- The engine and the recommendation builder are unchanged; the demo only calls them.

### F3.2 Code

| Path | Change |
|---|---|
| `src/app/(marketing)/welcome/page.tsx` | The hybrid: sheets, bands as sheets, the demo in The call, `LandingMotion` root, data-attribute reveals |
| `src/app/(marketing)/layout.tsx` | Imports `./marketing.css`; `overflow-x-clip` on the frame's root (RD-F-46) |
| `src/app/(marketing)/marketing.css` (new) | The capsule's focus scroll room and forced-colours fallback; the landing's rules scoped under `.landing` (screen-only reveals below the hero, band photo ease, the demo's CSS switch, forced colours) |
| `src/components/marketing/marketing-frame.tsx` | The floating capsule header |
| `src/components/marketing/photo-band.tsx` | Optional `className`, `photoClassName`, `contentClassName` (defaults unchanged) |
| `src/components/marketing/landing-motion.tsx` (new, client) | The one-observer reveal root |
| `src/components/marketing/progression-demo.tsx` (new, server) | The demo's markup |
| `src/components/marketing/progression-demo-enhancer.tsx` (new, client) | The announcement, the settle marker and the shared "Show the sets" state |
| `src/lib/marketing/progression-demo.ts` (moved from `lib/marketing/concepts/`) | Sample data → the real engine and builder, on the server (`import "server-only"`); the odometer split removed |
| `src/components/marketing/reveal.tsx` | Removed (its one user is replaced) |
| `src/app/design-system/landing/**`, `src/components/marketing/concepts/**`, `src/lib/marketing/concepts/**` | Removed (RD-F-40) |

### F3.3 Tests

- `tests/unit/landing-progression-demo.test.ts`: the verdicts against the engine (state, tag, exact action and evidence; equality with `evaluateReactiveDecision`; one changed rep flips Progress to Hold; the trend check and Week 1 at 185 lb → stalled; announcements), and the gallery's gate.
- `tests/unit/landing-progression-demo-ui.test.tsx` (jsdom): the no-JS markup, the radio group, the announcement on a switch and never on first render, a pre-hydration choice standing, the spoken read marks, the phone and 1024 px layouts, and `LandingMotion` (on-screen first, never armed under Reduce Motion, focus reveal).
- `tests/unit/marketing-pages.test.tsx`: the reveal hides nothing in the server markup, every `opacity: 0` rule's selector is gated on `[data-armed]` or is a keyframe step, and the armed rule is screen-only; the hero has no entrance motion; the capsule's scroll room and the frame's `overflow-x-clip`; every movement in `marketing.css` is inside `no-preference`; the capsule's forced-colours rule and the picker's outline; no other glass on the landing; The call carries the demo (radios, panels, the empty live region, both Exercise forms, no rolling number); the sheets' order and the bands as dark sheets; the truth-check file list extended to the new files.
- `tests/unit/marketing-routing-cta.test.ts`: the capsule's fit (mark alone below 390 px, the insets).
- `tests/unit/landing-photo-contrast.test.ts`: the band's own classes still lead.
- `tests/unit/invariant-guards.test.ts`: the demo's new path as the engine's one caller outside the read layer, marked `server-only`.
- The screenshot baselines (`e2e/visual/public-pages.spec.ts`, `help-public.spec.ts`) change and are regenerated from the PR preview by the coordinator; their specs need no selector change.

### F3.4 Acceptance

1. The landing reads as one continuous page of curved sheets; the bands are dark sheets with a gentle photo ease; nothing scrolls sideways at 320–1440 px on `/`, `/welcome`, `/pricing` or `/help`. The hero paints with no entrance motion.
2. The header is a floating glass capsule on every public page; both actions fit from 320 px; it is opaque under Reduce Transparency and forced colours.
3. The call's demo works with mouse, touch, keyboard and screen readers, and with JavaScript off; on phones it is the picker and one result card with the sets on request.
4. Reduce Motion: nothing moves and nothing is hidden. No JavaScript: every section is visible.
5. Every existing landing truth, CTA, photo and accessibility test passes unweakened.
6. On the PR preview at 390 px with 4× CPU throttling, LCP, CLS, long tasks and JavaScript are measured against the pre-F3 live landing (LCP 336 ms, CLS 0, one 56 ms long task, 277 KB) by the coordinator's capture, and any regression beyond run-to-run noise is reported before acceptance.

## Resolved Decisions

| ID | Decision | Rationale | Authority |
|---|---|---|---|
| RD-F-1 | The pager **replaces** both the week's old heading (label + block line) and the control row: one header, with the title as the week section's heading. | Avoids saying the week twice and frees the row the owner found crowded. | Brief §6 ("fold the header… if that avoids duplication"); design.md §2.2 |
| RD-F-2 | **Label forms:** active-block weeks read `Week N of M` over `range · block`; other weeks read This week / Last week (over `range · blocks`) or their range (over the blocks or Between blocks). The range leads the detail so an ellipsis shortens the block name, never the dates; the relative words are always spoken. | Matches the owner's preferred `Week 3 of 6 / Dec 7–13`; never invents a week number outside a block; keeps block information visible. | Brief §6; RD-E-73; judgement |
| RD-F-3 | **This week** is a compact text button centred under the label, shown only off this week, visible "This week", spoken "Back to this week". | Discoverable without crowding the chevron row at 320 pt; spoken name says where it goes and contains the visible words (label-in-name). Tapping the label was rejected as undiscoverable. | Brief §6; WCAG 2.5.3; judgement |
| RD-F-4 | **Disabled chevrons** stay in place in a dimmer token (`edgeStrong` since F4, RD-F-25; `inputEdge` in F1, RD-F-14), `aria-disabled` / `accessibilityState.disabled`, non-interactive and out of the web tab order — the list pager's form. Next is disabled at this week (History looks back), Previous at the earliest week. | Consistency with the shipped pager; clear bounds; no layout shift. | RD-E-70; brief §6; existing History rule (server pages) |
| RD-F-5 | **Announcements:** web uses a polite atomic live region on the label (the pager is not remounted between weeks); iPhone announces the new week's phrase with `announce()` once it is shown, as `ui/Pager` does. Nothing is spoken for the first week. | Focus stays on the chevron, so the new week must be spoken; iOS ignores live regions. | A6 RD-A6-29; RD-E-70; design system accessibility |
| RD-F-6 | **iPhone loading:** while the next week loads, the screen renders the placeholder week with the pager `busy` (controls disabled) and the rows as a skeleton, instead of replacing the whole view with a skeleton. | Keeps VoiceOver focus on the pressed chevron and prevents double moves; no data or query change. | Brief §6 (state and accessibility); RD-E-73 (keepPreviousData already shipped) |
| RD-F-7 | **No new motion** (no label crossfade); the selection haptic on iPhone moves. | Nothing to gain from animating a label; never delays navigation; Reduce Motion needs no alternative. Haptic per the design system's paging row. | Brief §9, §10; overload-design-system haptics |
| RD-F-8 | iPhone `PlanScreen`'s "Back to this week" and Plan's week view are **out of scope**. | The brief names History only; Plan's week view is a different control with its own accepted design. | Brief §6; scope |
| RD-F-9 | `WORKOUT_ARCHIVE_COPY.earlierWeek` / `.laterWeek` are removed; the pager's words live in `HISTORY_WEEK_PAGER_COPY` beside the label helper. | One home for the pager's words; no dead copy. | CLAUDE.md (no second mechanism); judgement |
| RD-F-10 | `WeekPager` is recorded in this design doc's inventory (§2.9) and drawn in the web gallery; the governance and phase E design docs are not edited. | Approved docs of earlier phases stay as approved; the gallery carries the baseline. | CLAUDE.md (don't contradict approved docs); overload-design-system components rule |
| RD-F-11 | Help: `history-week-and-calendar` is rewritten in place (id stable), without a typed week number; no tour change; no What's New entry in F1 (phase F's note ships with the landing work). | The tours point at rows, not the controls; the validator refuses typed numbers. | RD-E-128; overload-help-content; overload-onboarding |
| RD-F-12 | **Web landmark:** the label (heading and live region) stays **inside** the `Weeks` `nav`, between the chevrons, in one `44 \| label \| 44` grid row whose three direct children are Previous, the label and Next (the 7ed20c15 layout). A unit test pins that order. A first attempt moved the label outside the landmark with a CSS subgrid; on the preview the subgrid didn't take effect in Chrome (both chevrons landed right of the label), so it was reverted. | The reviewer rated the heading inside the landmark acceptable; the label names what the controls move, so keeping it inside is coherent, and the plain grid row renders reliably. (Review N2, then the coordinator's layout check.) | Review of #546; coordinator's preview check |
| RD-F-13 | **One-line detail.** At the default text sizes the detail stays on one line on the web and on iPhone: the date range never shortens, the block context ends in an ellipsis. The shared label returns `range` and `context` separately for this. Only at the iPhone's accessibility text sizes (≥ 1.35×) do title and detail wrap, up to three lines each. Supersedes the two-line detail of RD-F-2's first form. | At 320 px the two-line detail looked crowded (coordinator's screenshot check); the dates are what orients, the block name is secondary and always spoken in full. | Brief §6 ("no crowded wrapping on narrow iPhones"); review of #546 |
| RD-F-14 | **Superseded by RD-F-25 (F4): the owner chose consistency with the other pagers.** As first decided in F1: **disabled chevron colour is `inputEdge`**, not `edgeStrong`: light #808999 (3.2:1 on the canvas) and dark #707989 (4.3:1), against the enabled `textSecondary` (5.8:1 / 7.4:1). The list pager (RD-E-70, web `Pagination`, iPhone `ui/Pager`) keeps `edgeStrong` in this slice: changing it moves phase E's accepted baselines across about ten screens while phase E awaits owner acceptance; recommended as a follow-up for one consistent disabled chevron. | `edgeStrong` (a hairline token at about 1.2:1) was almost invisible on light; `inputEdge` is the existing token meant for control outlines at 3:1, so a disabled chevron reads as there-but-inactive in both themes without a new token. | overload-design-system (tokens only, no opacity for disabled); review of #546 |
| RD-F-15 | **Focus when the control goes away.** Web: the week `h2` is `tabIndex={-1}`; a click on a pager link marks a move, and when the next week renders with focus on the body, the heading is focused. The logic lives in `WeekPager` (a client component rendered by the client `WeekBrowser`) so the pager owns its own refs. iPhone: after This week, `sendAccessibilityEvent(header, "focus")` moves VoiceOver to the header and the announcement is skipped (the focus move reads the phrase); a chevron at its bound stays mounted (disabled), so focus stays. | This week unmounts and a chevron at its bound stops being a link: focus must not fall to the page. Same focus API the app already uses (Profile, Help, tour). | WCAG 2.4.3; review of #546 (S2, S3); existing `sendAccessibilityEvent` pattern |
| RD-F-16 | **Spoken label on the web (RD-F-2 made true).** The `h2` carries the visible title `aria-hidden` and the full phrase in an `sr-only` span; the detail line is `aria-hidden`. So the heading, the section's name and the live region all say "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2", once. | RD-F-2 promised the relative words are always spoken; the first web version only exposed the visible text. | RD-F-2; review of #546 (S1) |
| RD-F-17 | **iPhone settle** is one `LayoutAnimation.configureNext`, **update-only**, `easeInEaseOut`, `motion.standard.durationMs` (200 ms), configured immediately before the new local order is set. The design system's cubic curve [0.2, 0, 0, 1] isn't available to `LayoutAnimation` on iOS (presets only), so the nearest preset is used at the standard duration. | React Native core, already used by `today/InvitationCard.tsx`: no dependency, no Reanimated, no drag or physics (D52), ships by OTA (fingerprint unchanged). Update-only because a reorder creates and deletes nothing. | Owner F4 decision; `motion.ts`; A4b D52; CLAUDE.md (no new libraries) |
| RD-F-18 | **Reduce Motion:** no `configureNext`; the rows change place instantly. Read with `useReduceMotion()`. The haptic and the announcement are the same either way. | The design system requires a Reduce Motion alternative; instant is what the screen did before F4. | overload-design-system (Reduce Motion); `InvitationCard.tsx` pattern |
| RD-F-19 | **The revert animates too:** a 409 and any other failure call the same settle (skipped under Reduce Motion) just before the server's order is shown again. Only that one revert layout is animated; a later refetch that lands after it is not. | The row going back the way it came explains the revert better than a jump; one visual language for both directions; the warning haptic and note are unchanged. | Owner F4 decision ("same for the revert, or deliberately not — record which"); judgement |
| RD-F-20 | **No extra moved-row effect on iPhone** (no scale, tint or bounce), and the save is never delayed: `configureNext` is synchronous, and `setLocal`, the haptic, the announcement and `mutateAsync` run in the same tick. | The slide already shows which rows moved; a per-row effect would need extra animated state per row for little gain. The owner asked for subtle feedback that never delays the save. | Owner F4 decision ("only if cheap and native-friendly"; "never delay the save") |
| RD-F-21 | **One phrase for a move**, `reorderPositionLabel` in `@overload/shared/plan/order`: "<Exercise>, position n of m". The iPhone's inline string moves to it (same words). | The owner asked for the iPhone's words on the web; one home avoids drift. | Owner F4 decision; CLAUDE.md (shared package for shared copy) |
| RD-F-22 | **Web announcement after a confirmed move only**, from the refreshed `exercises` — the server's order, not a client guess, waiting while the row still shows at its old index — in a polite `role="status"` `sr-only` region that is always mounted and emptied by the Reorder / Done toggle. Cleared at each move so a repeated phrase is spoken again; nothing on failure. | Announcing before confirmation could state a position that the server then refused; an always-mounted region is announced reliably and never carries stale words into a reopened Reorder (review of #548). | Owner F4 decision; WCAG 4.1.3 |
| RD-F-23 | **Web focus** is restored after the transition (not in a `requestAnimationFrame` from the action), only when focus is on the body or inside the list: the pressed arrow, or the row's other arrow when the pressed one is disabled (top or bottom); after a failure, the pressed arrow. A rejected request (offline) is caught and handled as a refused move — the toast in the action's own words, nothing announced, focus restored, nothing left pending — rather than reaching the error page. | The old focus call could target a disabled button and leave focus on the body. While pending both arrows are disabled, so focus is restored only once they are enabled again; a lifter who tabbed away meanwhile is not pulled back (review of #548). | Owner F4 decision; WCAG 2.4.3 |
| RD-F-24 | **No moved-row tint on the web.** | The status line and stable focus carry the feedback; the iPhone has no tint either (parity), and a tint would need a timer and a Reduce Motion variant for no accessibility gain. | Owner F4 decision (tint optional); judgement |
| RD-F-25 | **Supersedes RD-F-14: the owner chose consistency with the other pagers.** The History week pager's disabled chevrons use `edgeStrong` — web `text-edge-strong`, iPhone `colors.edgeStrong` — the same token and treatment as web `layered/pagination.tsx` and iPhone `ui/Pager`. Behaviour unchanged. | One disabled chevron across every pager; the owner preferred consistency over RD-F-14's extra contrast. | Owner F4 decision (2026-12-17); RD-E-70 |
| RD-F-26 | **Guidance:** no help change (no article describes the reorder buttons or the pager's colours; "Add exercises in your order" still holds), no tour step, no What's New entry in F4 (phase F's note ships at closeout, RD-F-11). | Accessibility and feedback polish on existing controls; nothing new to find or learn. | overload-onboarding; overload-help-content; RD-F-11 |
| RD-F-27 | **Not built in F4:** workout set-ring animations, number odometers and sliding tab indicators. | Owner decision: not yet. | Owner F4 decision (2026-12-17) |
| RD-F-30 | **The owner's hybrid, on the live landing:** A's sheets and photo treatment, B's demo in The call, C's floating glass header. B's story line, C's carousel and C's tilted hero are left out. | The owner's decision of 2026-12-17, verbatim in `concepts.md`. | Owner decision 2026-12-17; brief §11 Phase 3 |
| RD-F-31 | **The capsule header is on every public page**, not the landing alone. | One shared public frame; a header that changes shape between `/` and `/pricing` would feel inconsistent. Approved by the coordinator. | Judgement; coordinator approval |
| RD-F-32 | **Capsule fit:** inset 12 px (16 px from 768 px), 12 px inside; the mark stands alone below 390 px. | The capsule has 48 px less than the viewport; with the full lockup both actions need about 330 px, which 375 px does not give. Keeps RD-D-93's promise (no sideways scroll from 320 px). | RD-D-93; F2 review |
| RD-F-33 | **Glass only on the header capsule.** The `glass` utility for Reduce Transparency and missing blur support; `Canvas` with a `CanvasText` border and no blur in forced colours (`marketing.css`). The demo's picker is the solid segmented control. | The owner: "C's floating glass header as the only significant glass treatment"; the design system: glass is for floating chrome. | Owner decision; overload-design-system |
| RD-F-34 | **Sections are A's layered sheets; bands are dark sheets** with a scroll-timeline photo ease. Supersedes D's hairline-separated bands on the landing. Band text, scrims and photo zones are unchanged. | The owner chose A's transitions and photography treatment as the foundation. | Owner decision; `concepts.md` §2 |
| RD-F-35 | **A's reveal replaces `Reveal` on the landing** (12 px fade-rise, 20 px rise for media, 70 ms stagger, one observer), overriding RD-D-98's 8 px reveal there. It hides nothing until armed after hydration, shows what is on screen first, reveals a focused element at once, and is never armed under Reduce Motion. `reveal.tsx` is removed. | The accepted `Reveal` rendered content at opacity 0 until hydration, so with JavaScript off it never appeared; A's reveal was reviewed in F2. Approved by the coordinator. | Owner decision (A's transitions); brief §9 (functional without JS); coordinator approval |
| RD-F-36 | **The demo is a server component plus a tiny client enhancer**, with no lazy loader. The engine runs on the server; the enhancer only announces a switch and marks the settle. | The demo works with no script through native radios and `:has`; with under 1 KB of script there is nothing worth lazy-loading (brief §9 "lazy-load nonessential demonstrations" is met by shipping almost none). Approved by the coordinator. | Brief §5, §9; coordinator approval |
| RD-F-37 | **No rolling number.** The action changes in place; after a switch the result and marks settle with opacity and transform (≤ 200 ms), instant under Reduce Motion. | The owner deferred number odometers with the microinteractions; read as applying to the demo too. | Owner decision (microinteractions); coordinator |
| RD-F-38 | **Phones streamlined:** below 1024 px the picker and one result card, the logged sets behind "Show the sets"; from 1024 px the three steps. Hints show from 1024 px. Both layouts are in the markup and CSS picks one (no layout shift, no script). | The owner: streamline on mobile without removing the core function. | Owner decision |
| RD-F-39 | **The call keeps its Exercise pair** (desktop from 1024 px, phone below): words, demo, capture in reading order; from 1024 px the capture sits left of the words and the demo spans the width below. | Keeps every accepted capture and the "≥ 9 frames, both Exercise forms" contract instead of lowering it. Approved by the coordinator. | RD-D-96; coordinator approval |
| RD-F-40 | **The concept previews are removed** (`/design-system/landing/**` and their code). `concepts.md` and `assets/concepts/` stay as the record; `lib/env/preview-routes.ts` stays for the gallery. | The selection is made and the hybrid is the staging landing; previews would drift from it. Approved by the coordinator. | Coordinator approval |
| RD-F-41 | **The public pages' CSS lives in `src/app/(marketing)/marketing.css`**, imported by the marketing layout and scoped (`.marketing-capsule`, `.landing`). `globals.css` and the tokens are untouched. | Keeps landing motion out of the app's global CSS; the layout, not the page, imports it because the unit tests render the page without a CSS loader. | Coordinator brief; judgement |
| RD-F-42 | **The landing never scrolls sideways:** `overflow-x: clip` on the landing root (not `hidden`, so the sticky header still works), and no sideways reveal offsets. | The F2 review found a 24 px sideways reveal widening the page on phones. | F2 review |
| RD-F-43 | **Test updates, none weakened:** RD-D-93's fit test moves to 390 px with the capsule; the old reveal test is replaced by tests of the new reveal and of `marketing.css`; the truth-check list gains the new files; the engine guard follows the demo's new path; the band test checks the band's classes lead. | Each test keeps or tightens its invariant under the new design. | CLAUDE.md (no weakened assertions) |
| RD-F-44 | **The hero has no entrance motion** (supersedes RD-F-35's hero rise and settle): its label, headline, lead, actions and Today capture paint at once; the reveals stay for the sections below it, and the hero's keyframes are removed. | The PR preview measured `/welcome` LCP at a 452 ms median against the old 336 ms; the hero holds the largest paint, so it must not wait on a fade or delay. | PR #549 review; brief §9 (mobile performance is a gate) |
| RD-F-45 | **Radii from tokens, one curve constant:** the picker is `rounded-field` (14 px) with `rounded-md` (10 px) options; the sheets' 40 / 64 px curve is larger than every radius token (the largest, `sheet`, is 28 px), so it stays one documented constant (`CURVE` in the landing page). | Token-only styling where a token exists. | `overload-design-system`; PR #549 review |
| RD-F-46 | **No public page scrolls sideways:** `overflow-x: clip` on the public frame's root as well as the landing (clip, not hidden, so the sticky capsule keeps working). The capture's overflow sweep covers `/pricing` and `/help` too. | The capsule is on every public page, so its fit is checked on more than the landing. | PR #549 review |
| RD-F-47 | **Focus is never hidden under the capsule:** `html:has(.marketing-capsule) { scroll-padding-top: 5rem }` (the 12 or 16 px inset, the 52 px capsule and a margin). Reveal hiding is `@media screen` only, so a printed page shows every section. | WCAG 2.4.11 (focus not obscured); print. | PR #549 review |
| RD-F-48 | **"Show the sets" keeps its state across scenarios:** each scenario's disclosure is copied to the others on toggle by the existing enhancer (no new script). Hints are worded in the engine's terms and exactly true of each sample ("At the top last time only"; "A set below the range, twice"). | Switching scenarios should not close what the lifter opened; the hints must not overstate. | PR #549 review |

## Open Questions

None for F1, F3 or F4. F3's browser checks (the preview capture, real devices, screen readers, Windows High Contrast) are listed in its PR as unverified until run. iPhone simulator screenshots and on-device VoiceOver / Dynamic Type checks are unverified in this run (owner steps in the PR). F4: the iPhone settle (feel and timing on a device, with and without Reduce Motion) and a real screen reader on the web reorder are unverified in the run; the History pager screenshot baselines with a disabled chevron need regenerating by the parent run.
