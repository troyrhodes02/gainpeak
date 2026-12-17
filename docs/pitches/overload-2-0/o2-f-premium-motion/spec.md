# GainPeak 2.0 phase F — spec (slice F1: UX-06, the compact History week pager)

**Status:** slice F1 on `staging` only. **Client scope:** web and iPhone. **Capability:** Free (History). **Inputs:** `pitch.md` §6, §7, §9, §10, §12; `design.md` §2; `preview.tsx` (the visual contract); phase E spec RD-E-70 (the list pager) and RD-E-73 (one week at a time). The landing concepts (Phase A) are a separate slice behind the owner's selection gate and are not specified here.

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
  - Chevron enabled: `next/link` with `aria-label` (Previous week / Next week), `rel="prev" | "next"`, 44 × 44, `text-text-secondary hover:bg-surface-raised hover:text-foreground`, the shared focus ring, Lucide `ChevronLeft` / `ChevronRight` 22 px at 1.75 stroke. Disabled: `<span role="link" aria-disabled="true" aria-label=…>` with `text-input-edge` (RD-F-14), no href, not focusable (RD-E-70's form).
  - The label block is `aria-live="polite" aria-atomic="true"`. The title is `<h2 id={headingId} tabIndex={-1}>` (17/22, 500, `text-balance`, tabular) holding `<span aria-hidden>{title}</span><span class="sr-only">{spoken}</span>` (RD-F-2). The detail is an `aria-hidden` `<p>` on one line (`flex justify-center whitespace-nowrap`): the range `shrink-0`, a `·` `shrink-0`, the context `min-w-0 truncate`; `title` = the full detail (RD-F-13).
  - This week: `next/link` to `thisWeekHref`, `aria-label="Back to this week"`, visible "This week", `min-h-11 px-3 rounded-full text-[14px] font-medium text-accent-text hover:bg-accent-soft`, centred under the row; absent when `thisWeekHref` is null.
  - Focus (RD-F-15): a click on a pager link (capture on the `nav`) marks a move; when the next week's label renders and `document.activeElement` is the body (the control went away), the `h2` is focused.
- `src/components/history/history-weeks.tsx`: `WeekBrowser` keeps its props (`earlierHref`, `laterHref`, `thisWeekHref` — the server pages are unchanged apart from comments) and renders `<section aria-labelledby="history-week-heading">` with `WeekPager` then `WeekSection` (now the rows and the empty line only). Not keyed by week, so the pager (and focus) survives a week change.
- Gallery: `src/app/design-system/history-pager-gallery.tsx` draws four states through the shipped `WeekPager` and the shared label (mid-block; this week at the earliest week, both disabled; an older week with This week; outside any block at the earliest week). The screenshot baselines are regenerated by the parent run from the Vercel preview, not in this slice's commit.

## 5. iPhone (`apps/mobile`)

- New `src/history/WeekPager.tsx` → `WeekPager({ label, onPrevious, onNext, onThisWeek, busy })`:
  - Two 44 × 44 `Pressable` chevrons drawn as `ui/Pager`'s edges (SF `chevron.left` / `chevron.right` from the icon map, `textSecondary`, `surfaceRaised` press) but disabled in `inputEdge` (RD-F-14), `accessibilityLabel` Previous week / Next week, `accessibilityState.disabled` when the handler is null or `busy`.
  - The label `View` is `accessible`, `accessibilityRole="header"`, `accessibilityLabel={label.spoken}`; the title `sectionTitle`, `numberOfLines` 2 (3 at `useLargeText()`). The detail at the default sizes is one row (`history-week-detail`): the range `Text` (1 line), a `·`, and the context `Text` (`numberOfLines={1}`, tail ellipsis, `flexShrink: 1`) — RD-F-13; at `useLargeText()` it is one `caption` `Text` of the whole detail, `numberOfLines={3}`.
  - This week: the shared `Button` (`variant="text"`, `size="md"`), label "This week", `accessibilityLabel="Back to this week"`, disabled while `busy`.
  - A move: `haptic.selection()` then the handler. The new week's `spoken` is announced with `announce()` when it changes (never for the first week shown) — except after This week, when `AccessibilityInfo.sendAccessibilityEvent(header, "focus")` moves VoiceOver to the header instead (which reads it; no announcement as well) — RD-F-15.
- `src/history/HistoryScreen.tsx` (`HistoryListScreen`): while the next week loads (`head.isPlaceholderData && !head.isError`), the screen renders from the placeholder week with `busy` set, so the pager stays mounted and VoiceOver focus stays on the chevron; `WeekSection` (now rows only) shows its own skeleton. `later` is `undefined` (Next disabled) at this week or when `nextWeekStart` is null, as before. The error states are unchanged.

## 6. Tests

| Where | What |
|---|---|
| `apps/web/tests/unit/logged-exercise-list.test.ts` | `historyWeekPagerLabel` for an active week (this, last, older), outside the active block (this week between blocks, last week of another block, a cross-year week over two blocks); the pager words |
| `apps/web/tests/unit/history-layered-ui.test.tsx` | Chevrons and This week are links with the right names and hrefs; Next disabled at this week (span, `role="link"`, `aria-disabled`, no href, not focusable, `text-input-edge`); Previous disabled at the earliest week; the label is the section's `h2` (`tabIndex=-1`), between the chevrons inside the `Weeks` landmark, whose name is the spoken phrase (visible title and detail `aria-hidden`), in a polite atomic region; the one-line detail (range `shrink-0`, block `truncate`); a block-boundary week; a between-blocks week; no Earlier/Later words, no button; **focus:** re-rendering with a new week keeps the pager node and the focused chevron; This week and a chevron reaching its bound move focus to the heading; a week change not from the pager never takes focus; **visual order:** one row whose direct children are Previous, the label (with the `h2`) and Next, in that DOM order, no subgrid, with This week under the row |
| `apps/mobile/tests/history-week-pager.test.tsx` | Light and dark: labels and header phrase; disabled (shown, not hidden) at both bounds; chevron icon colours `textSecondary` enabled and `inputEdge` disabled; This week only off this week; the selection haptic and the spoken new week; This week moves VoiceOver focus to the header without an announcement; busy holds every control; one-line detail at default text, title and detail up to three lines at large text |
| `apps/mobile/tests/history.test.tsx` | This week's header and disabled Next; Previous → the earlier week replaces this one, the route keeps `week`, Previous disabled at the earliest week, Next and Back to this week return; an earlier block's week (boundary); a between-blocks week; the pager instance (and focus) survives a loading week; the load-error path keeps Back to this week |
| Help | `help-catalog` validator passes with the rewritten article |

## 7. Acceptance

1. History → Workouts on the web (390, 768, 1024, 1440; light and dark) and on iPhone shows `‹ label ›` with the range and block under it; no Earlier week / Later week / Back to this week row remains.
2. At this week Next is shown disabled; at the earliest week Previous is shown disabled; both are dimmed by token (`inputEdge`), clearly visible in light and dark, not hidden, and do nothing.
3. This week appears only off this week and returns to it; its spoken name is Back to this week.
4. Paging, the URL (`?week=`), the iPhone `week` param, and returning from an opened workout behave as before.
5. At 320 px / iPhone SE the detail stays on one line (the dates whole, the block name shortened); at the largest iPhone text sizes title and detail may take three lines; the chevrons keep their place.
6. VoiceOver / screen readers hear Previous week, Next week, Back to this week, and the whole new week phrase after a move; focus is never lost to the page when the pressed control goes away.
7. The Expo fingerprint is unchanged (JS only, by OTA).

## Resolved Decisions

| ID | Decision | Rationale | Authority |
|---|---|---|---|
| RD-F-1 | The pager **replaces** both the week's old heading (label + block line) and the control row: one header, with the title as the week section's heading. | Avoids saying the week twice and frees the row the owner found crowded. | Brief §6 ("fold the header… if that avoids duplication"); design.md §2.2 |
| RD-F-2 | **Label forms:** active-block weeks read `Week N of M` over `range · block`; other weeks read This week / Last week (over `range · blocks`) or their range (over the blocks or Between blocks). The range leads the detail so an ellipsis shortens the block name, never the dates; the relative words are always spoken. | Matches the owner's preferred `Week 3 of 6 / Dec 7–13`; never invents a week number outside a block; keeps block information visible. | Brief §6; RD-E-73; judgement |
| RD-F-3 | **This week** is a compact text button centred under the label, shown only off this week, visible "This week", spoken "Back to this week". | Discoverable without crowding the chevron row at 320 pt; spoken name says where it goes and contains the visible words (label-in-name). Tapping the label was rejected as undiscoverable. | Brief §6; WCAG 2.5.3; judgement |
| RD-F-4 | **Disabled chevrons** stay in place in a dimmer token (`inputEdge`, RD-F-14), `aria-disabled` / `accessibilityState.disabled`, non-interactive and out of the web tab order — the list pager's form. Next is disabled at this week (History looks back), Previous at the earliest week. | Consistency with the shipped pager; clear bounds; no layout shift. | RD-E-70; brief §6; existing History rule (server pages) |
| RD-F-5 | **Announcements:** web uses a polite atomic live region on the label (the pager is not remounted between weeks); iPhone announces the new week's phrase with `announce()` once it is shown, as `ui/Pager` does. Nothing is spoken for the first week. | Focus stays on the chevron, so the new week must be spoken; iOS ignores live regions. | A6 RD-A6-29; RD-E-70; design system accessibility |
| RD-F-6 | **iPhone loading:** while the next week loads, the screen renders the placeholder week with the pager `busy` (controls disabled) and the rows as a skeleton, instead of replacing the whole view with a skeleton. | Keeps VoiceOver focus on the pressed chevron and prevents double moves; no data or query change. | Brief §6 (state and accessibility); RD-E-73 (keepPreviousData already shipped) |
| RD-F-7 | **No new motion** (no label crossfade); the selection haptic on iPhone moves. | Nothing to gain from animating a label; never delays navigation; Reduce Motion needs no alternative. Haptic per the design system's paging row. | Brief §9, §10; overload-design-system haptics |
| RD-F-8 | iPhone `PlanScreen`'s "Back to this week" and Plan's week view are **out of scope**. | The brief names History only; Plan's week view is a different control with its own accepted design. | Brief §6; scope |
| RD-F-9 | `WORKOUT_ARCHIVE_COPY.earlierWeek` / `.laterWeek` are removed; the pager's words live in `HISTORY_WEEK_PAGER_COPY` beside the label helper. | One home for the pager's words; no dead copy. | CLAUDE.md (no second mechanism); judgement |
| RD-F-10 | `WeekPager` is recorded in this design doc's inventory (§2.9) and drawn in the web gallery; the governance and phase E design docs are not edited. | Approved docs of earlier phases stay as approved; the gallery carries the baseline. | CLAUDE.md (don't contradict approved docs); overload-design-system components rule |
| RD-F-11 | Help: `history-week-and-calendar` is rewritten in place (id stable), without a typed week number; no tour change; no What's New entry in F1 (phase F's note ships with the landing work). | The tours point at rows, not the controls; the validator refuses typed numbers. | RD-E-128; overload-help-content; overload-onboarding |
| RD-F-12 | **Web landmark:** the label (heading and live region) stays **inside** the `Weeks` `nav`, between the chevrons, in one `44 \| label \| 44` grid row whose three direct children are Previous, the label and Next (the 7ed20c15 layout). A unit test pins that order. A first attempt moved the label outside the landmark with a CSS subgrid; on the preview the subgrid didn't take effect in Chrome (both chevrons landed right of the label), so it was reverted. | The reviewer rated the heading inside the landmark acceptable; the label names what the controls move, so keeping it inside is coherent, and the plain grid row renders reliably. (Review N2, then the coordinator's layout check.) | Review of #546; coordinator's preview check |
| RD-F-13 | **One-line detail.** At the default text sizes the detail stays on one line on the web and on iPhone: the date range never shortens, the block context ends in an ellipsis. The shared label returns `range` and `context` separately for this. Only at the iPhone's accessibility text sizes (≥ 1.35×) do title and detail wrap, up to three lines each. Supersedes the two-line detail of RD-F-2's first form. | At 320 px the two-line detail looked crowded (coordinator's screenshot check); the dates are what orients, the block name is secondary and always spoken in full. | Brief §6 ("no crowded wrapping on narrow iPhones"); review of #546 |
| RD-F-14 | **Disabled chevron colour is `inputEdge`**, not `edgeStrong`: light #808999 (3.2:1 on the canvas) and dark #707989 (4.3:1), against the enabled `textSecondary` (5.8:1 / 7.4:1). The list pager (RD-E-70, web `Pagination`, iPhone `ui/Pager`) keeps `edgeStrong` in this slice: changing it moves phase E's accepted baselines across about ten screens while phase E awaits owner acceptance; recommended as a follow-up for one consistent disabled chevron. | `edgeStrong` (a hairline token at about 1.2:1) was almost invisible on light; `inputEdge` is the existing token meant for control outlines at 3:1, so a disabled chevron reads as there-but-inactive in both themes without a new token. | overload-design-system (tokens only, no opacity for disabled); review of #546 |
| RD-F-15 | **Focus when the control goes away.** Web: the week `h2` is `tabIndex={-1}`; a click on a pager link marks a move, and when the next week renders with focus on the body, the heading is focused. The logic lives in `WeekPager` (a client component rendered by the client `WeekBrowser`) so the pager owns its own refs. iPhone: after This week, `sendAccessibilityEvent(header, "focus")` moves VoiceOver to the header and the announcement is skipped (the focus move reads the phrase); a chevron at its bound stays mounted (disabled), so focus stays. | This week unmounts and a chevron at its bound stops being a link: focus must not fall to the page. Same focus API the app already uses (Profile, Help, tour). | WCAG 2.4.3; review of #546 (S2, S3); existing `sendAccessibilityEvent` pattern |
| RD-F-16 | **Spoken label on the web (RD-F-2 made true).** The `h2` carries the visible title `aria-hidden` and the full phrase in an `sr-only` span; the detail line is `aria-hidden`. So the heading, the section's name and the live region all say "Week 3 of 6, This week, Dec 7 – 13, Strength Block 2", once. | RD-F-2 promised the relative words are always spoken; the first web version only exposed the visible text. | RD-F-2; review of #546 (S1) |

## Open Questions

None for F1. iPhone simulator screenshots and on-device VoiceOver / Dynamic Type checks are unverified in this run (owner steps in the PR).
