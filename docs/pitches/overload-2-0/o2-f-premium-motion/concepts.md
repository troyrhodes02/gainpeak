# GainPeak 2.0 phase F — three landing concepts (owner selection gate)

> Phase F (`o2-f-premium-motion`), brief §4 (Phase A) and §5 (LANDING-02, MOTION-01, MOTION-02). Staging only. Slice F2.
>
> **The live landing page is unchanged.** Nothing under `apps/web/src/app/(marketing)/`, `apps/web/src/components/marketing/*.tsx` or `apps/web/src/lib/marketing/*.ts` is edited, and `globals.css` is untouched. The concepts are preview routes beside the design-system gallery, gated the same way (not-found on a Production build, `noindex`). The final landing waits for the owner's choice (brief §4 approval gate).

> **Owner decision 2026-12-17.** The owner approved the hybrid: *"Cinematic Flow (A) + Interactive Product Story (B) + the restrained floating glass header from C."* A's layered, cinematic section transitions and photography treatment are the foundation; B's interactive Progress / Hold / Deload demonstration goes into "The call" with the real progression rules and clearly labelled sample data; C's floating glass header is the only significant glass, with solid fallbacks for reduced transparency, forced colours and unsupported browsers. B's scroll-progress line, C's screenshot carousel and C's tilted hero are omitted. Slice F3 builds it on the live landing (`design.md` §5, `spec.md` §F3, RD-F-30 on) and removes the preview routes below; this document and `assets/concepts/` stay as the record of the three concepts.

## Routes

| Route | What |
|---|---|
| `/design-system/landing` | Index: the three concepts side by side, each with its description and cost, and the gate statement |
| `/design-system/landing/cinematic-flow` | Concept A — Cinematic Flow |
| `/design-system/landing/product-story` | Concept B — Interactive Product Story |
| `/design-system/landing/glass-depth` | Concept C — Glass & Depth |

Each concept is the whole landing page. A small preview switcher ("All previews · A · B · C") moves between them. It is an opaque pill, not glass, so its text keeps AA contrast over the photo bands. On phones it sits in the page's flow just above the footer, so it can never cover the demo's picker or the carousel's controls; from 768 px it floats at the bottom right. Open them on the staging preview (they are public paths, like the gallery, and need no auth session). On Production they answer not-found.

**Code** (new files, one shared gate, and two guard-test additions):

- `apps/web/src/app/design-system/landing/` — `layout.tsx` (noindex, loads `concepts.css`), `page.tsx` (the index), one `page.tsx` per concept, and `concepts.css` (all concept motion, scoped under `.lc`).
- `apps/web/src/components/marketing/concepts/` — `concept-frame.tsx` (skip link, the three header shapes, `main`, the live footer, the switcher), `motion-root.tsx` (the one reveal observer), `parts.tsx` (the live page's pieces with the live words), `concept-photo-band.tsx` (the live band plus class hooks), `shots.tsx` (glass-rim frames and the hero preload), `progression-demo.tsx` (the LANDING-02 island), `capture-carousel.tsx` (C).
- `apps/web/src/lib/marketing/concepts/` — `progression-demo.ts` (sample data → real engine) and `catalog.ts`.
- `apps/web/src/lib/env/preview-routes.ts` — `previewRoutesAllowed`, the one gate the design-system gallery and these previews both import. The gallery's behaviour is unchanged: the same rule, moved out of its page.
- `apps/web/tests/unit/web-accessibility-guards.test.ts` — one allow-list entry: the concepts frame's `main#main`, the skip link's target, takes `outline-none` exactly as the live public frame's does.
- `apps/web/tests/unit/invariant-guards.test.ts` — one test, beside the rule that pages and components never reach the engine: outside the read layer (`src/lib/progression/`) the engine has exactly one caller, the demo, and the demo imports no data layer, Prisma, auth or session module.
- Tests: `tests/unit/landing-concepts.test.tsx`, `tests/unit/landing-concepts-demo-ui.test.tsx`.

## 0. What every concept keeps

- **Identity (brief §2):**
  - the GainPeak lockup and Twin Peak mark (`GainPeakLockup`, unchanged);
  - the Balanced tokens only, with no literal colours and no new colours;
  - Geist and sentence-case labels;
  - no glow (OD-15);
  - icons from the shared map only.
- **Content:** every section of the live page, in the live order, with the live words from `lib/marketing/copy.ts` and its claim ledger:
  - hero, Today, The call (Pro), the effort band;
  - The log, Per gym, Friends (with the privacy line), Help;
  - the boundary band;
  - Plans: the shared Free list, Pro from capabilities, and the server-resolved availability;
  - Where it runs, and the closing band.

  The concepts add no claim, number, testimonial or price. The unit tests run the live landing's truth checks over each concept: banned phrases, exclamation marks, invented numbers, social proof and unshipped claims.
- **Calls to action:** the server-resolved `ModeCta` in the hero, header and closing band. Every button goes to the same real route as on the live page (`/signup`, `/login`, or `/` when signed in) and follows the deployment's signup mode: closed mode offers no signup. Help links go to the same six `/help/<article>` pages, and See pricing to `/pricing`.
- **Media:**
  - **Captures:** the real E9 captures from `lib/marketing/screenshots.ts`, with light and dark sources per frame.
  - **Photo bands:** the three E7 bands in their approved placements:
    - effort, between The call and The log;
    - boundary, behind "What GainPeak won't do";
    - closing, behind the sign-up.
  - **Scrims:** the same measured `PHOTO_SCRIM`, so `landing-photo-contrast.test.ts` still describes what the concepts draw.
  - Bands stay dark in both themes, decorative (`alt=""`), lazy and pre-sized. A test pins every `<img>`/`<source>` to a capture, a band or the mark.
- **Accessibility floor:**
  - one h1, and every section labelled by its h2 (tested);
  - a skip link to `main`;
  - 44 px targets and the global 2 px focus outline;
  - nothing conveyed by colour alone.

## 1. Shared motion system (all three)

One small, browser-native toolkit in `concepts.css`, loaded only by these routes.

| Mechanism | Used for | Cost | Without JS | Reduce Motion |
|---|---|---|---|---|
| CSS keyframes on first paint | Hero text stagger (opacity + 10 px rise, 70 ms steps, ≤ 520 ms). Hero capture settle: transform only, never opacity, so the LCP image paints at once | compositor only | plays (pure CSS), ends visible | none: every animation sits inside `prefers-reduced-motion: no-preference` |
| One `IntersectionObserver` (`MotionRoot`) | One-time section reveals: fade + 12 px rise, a 20 px rise for media, or 24 px from a side (B, from 1024 px only; below that they rise), with an optional `--i` stagger of 70 ms. Keyboard focus landing inside a still-hidden reveal shows it at once (`focusin`) | one observer for the page; each element is unobserved once shown | nothing is hidden. The hidden state needs `data-lc-armed`, which only JS sets, and anything already on screen or above it is marked shown before arming, so nothing visible ever blinks | never armed; content is simply there |
| `animation-timeline` under `@supports` | Scroll-linked depth: in A, the band photograph eases 1.06 → 1; in C, the hero captures flatten from 6° over the first 60vh; in B, the story line fills | compositor (transform) | progressive enhancement. Unsupported browsers (Firefox today, Safari before 26) show the settled state | rule sits inside `no-preference` |
| CSS `:has(input:checked)` | The LANDING-02 scenario switch (§5) | none | **fully works**: native radios switch panels | panel and mark animations off; the switch is instant |

Rules held throughout:

- Transform and opacity only: no animated blur or filter, no looping clip-path, no layout properties.
- Nothing loops.
- No scroll-jacking, no pinning, no forced sequence.
- No sideways scrolling: the concept root has `overflow-x: clip` (which, unlike `hidden`, keeps the sticky headers working), and the sideways reveal offsets apply only from 1024 px.
- No orbs, dot grids, neon, spotlight cursors, hover lifts or constant hover motion.
- **Reduce Transparency** turns every translucent surface opaque through the `glass` utility (`glassSolid`): A's header bar, C's capsule header, picker capsule, screenshot rims and carousel buttons. The rims reuse the utility rather than a concept-only class.
- **Forced colours:** `concepts.css` gives every `.lc .glass` surface a `Canvas` background, no backdrop filter, and a `CanvasText` border. The demo's checked option keeps a `Highlight` outline, because its fill is dropped.
- **Increase Contrast** keeps the bands' `photo-band-boost`.

## 2. Concept A — Cinematic Flow

**The idea.** The page reads as one continuous film instead of stacked rectangles:

- Each section is a *sheet* that slides over the last with a large, gentle top curve: radius 40 px on phones and 64 px from 768 px, overlapping by the same amount.
- Sheets alternate `surface` and `canvas`.
- The dark photographic bands are full-bleed sheets, and the light product sheets curve back over them.
- Motion is quiet and cumulative: text settles, captures rise a few pixels, photography breathes in. Never a stunt.

| Section | Treatment |
|---|---|
| Header | The live glass bar (sticky, `glass`, hairline) |
| Hero | Canvas wash as live. The label, the title lines, the body and the buttons stagger in (CSS). The Today pair settles 16 px with a 0.985 → 1 scale (transform only) |
| Today, The call | Sheets with no hairlines. The text column reveals with a 70 ms stagger; the capture rises 20 px |
| The call (Pro) | The live words and capture, plus the **compact LANDING-02 demo** under the paragraphs: segmented picker, a result card, and "Show the sets" |
| Effort band | A dark sheet with the same curved top over the call. The photograph eases 1.06 → 1 as the band crosses the viewport (scroll timeline); the heading and line settle |
| The log | The light sheet curves back *over the bottom of the photograph*, the transition from photography back to product the brief asks for. The History/Workout pair rises into place |
| Gyms, Friends, Help | Sheets continue; captures alternate sides; the privacy card settles after its paragraph |
| Boundary band | Same dark-sheet treatment; the photograph breathes in |
| Plans | Free and Pro cards rise with a stagger. The Pro card keeps its accent edge |
| Where it runs | A sheet |
| Closing band | The photograph eases in. The label, heading, body and `ModeCta` settle in sequence, ending as a stable call to action on the dark photograph |

- **Glass:** the header only, as live.
- **Phone vs desktop:** the same sheets. Bands use the tall crops with the reserved photo zone on phones, and the wide frames from 768 px. The demo is compact on both.
- **Reduce Motion:** the sheets and curves stay, because they are layout. Every reveal, scale and stagger is off.
- **Reduce Transparency / forced colours:** the header is opaque; the sheets are already opaque.
- **No JS:** fully readable. The hero animation still plays (CSS) and the demo works (radios).
- **Performance and complexity:** the lowest of the three.
  - **JS:** the reveal observer (well under 1 KB) and the demo island.
  - **Animates:** about 40 small elements once each, plus three band photographs on a scroll timeline (compositor).
  - **Risk on slow devices:** negligible; the large band images are lazy, as live.

## 3. Concept B — Interactive Product Story

**The idea.** The app is the centerpiece:

- **The stage.** "The call" becomes a full-width **LANDING-02 stage** showing the core promise, *Log training → Understand the result → Know what to do next*. A sample lifter's Barbell Bench Press has three selectable recent histories. The sets the rule reads are raised and marked, and the real engine's call, next weight and reason settle in.
- **The story.** Every other capture sits in one consistent **device stage** that slides in from alternating sides, so the captures read as one product walkthrough.
- **The line.** From 1280 px, a thin brand line in the left gutter fills as the sections pass.

| Section | Treatment |
|---|---|
| Header | A solid canvas bar with a hairline (no glass) |
| Hero | As live (words left, the Today pair right), with the CSS text stagger and the capture settle |
| Today | The Spotlight capture in the device stage, sliding in from the side |
| The call (Pro), the stage | The section's label, title, paragraphs and Help link, then the stage. The stage is three steps, *1 · Logged sets*, *2 · The call* and *3 · Next time*, with the scenario picker above them. Beside it from 1024 px is the real Exercise capture as "this is the real screen", with the demo-account caption. The live order is kept; Today stays before it |
| Story line | From 1280 px, a 2 px `edge` line in the gutter with a `text-secondary` fill (`brand` is reserved for the symbol, rings, week segments and charts) tied to the story's scroll position (view timeline). It is a static line without support or under Reduce Motion. Decorative (`aria-hidden`), hidden behind the photo bands and in forced colours |
| The log, Friends, Help | Device stage, alternating sides |
| Bands | The live `PhotoBand` component, unchanged, with a one-time text settle. No photo motion: B spends its motion budget on the product |
| Plans, Where it runs, closing | As live, with settles |

- **Glass:** none.
- **Phone:** the stage stacks: the picker (a full-width segmented control with one-line hints), then the logged sets, the call and next time. The exercise capture follows. No story line.
- **Desktop:** the stage takes 8 of 12 columns, three cards across, beside the capture.
- **Reduce Motion:** the stage switches instantly, with no odometer roll and no mark settle. The story line is static and nothing slides.
- **Reduce Transparency:** nothing is translucent.
- **Forced colours:** the marks keep a shape (solid or dashed border) and their spoken words, not colour alone.
- **No JS:** the stage works (native radios and `:has`). Where `:has` is unsupported, the three scenarios are listed one after another, which is the static version.
- **Performance and complexity:** medium. JS is the same as A's. No engine code ships: the verdicts are computed on the server.
  - **Animates:** up to 6 marks and two result cards per switch (≤ 400 ms), and one scroll-linked line.
  - **Risk:** the stage is the tallest block on phones (about 1.5 viewports). Nothing blocks signup: the call to action is in the header and the hero.

## 4. Concept C — Glass & Depth

**The idea.** Atmosphere through layering, not effects:

- a floating glass capsule header;
- the hero's real captures stacked at three depths that flatten gently as you scroll;
- glass only on floating controls and screenshot rims;
- a product capture that overlaps the edge of a photograph, so foreground product and background photography meet;
- a small native carousel of the phone screens.

| Section | Treatment |
|---|---|
| Header | A capsule inset 12 px (16 px from 768 px), `rounded-full`, `glass` with the float hairline, holding the same links and `ModeCta`. Below 390 px it shows the GainPeak mark without the wordmark, so both actions fit at 360–389 px. The hero's wash runs up behind it. **Over the page's plain canvas the capsule's glass reads as nearly solid**: there is little behind it to blur, so the translucency only shows where it passes over captures and photographs |
| Hero | From 1024 px, three real captures at depth: the Spotlight phone capture behind on the left at 0.92 scale, the desktop Today in the middle, and the phone Today in front at the lower right. The stack tilts ≤ 6° (`rotateX`) and flattens to 0 over the first 60vh of scroll (scroll timeline). Phone: a single glass-rimmed capture with the same settle. The visible frame is preloaded per width and scheme, as the live hero does |
| Today, The call, Friends, Help | Captures in **glass-rimmed frames**: the 8 px rim is glass, and the screen itself is opaque |
| The call (Pro) | The demo in the text column with its **picker as a floating glass capsule**. The result card is solid `surface`: training data never sits on glass |
| Effort band → The log | From 1024 px, the Log's History/Workout pair rises up over the bottom of the band (about 224 px), with the product in front of the photograph, outside the band's text-safe left 55% |
| Boundary band, Plans | As live (solid cards) |
| Where it runs | A minimal native carousel of four phone captures (Today, Workout, Help, You) with CSS scroll-snap and native swipe, trackpad and keyboard scrolling. Two glass capsule buttons (Previous screen / Next screen) are drawn only with JS. The scroller is a labelled, focusable region. No blur or perspective on the slides |
| Closing | As live: `ModeCta` on the photograph, with the secondary button on `glassSolid` (the live rule) |

- **Glass (MOTION-02):** the header capsule, the demo picker capsule, the screenshot rims and the carousel buttons. Never content cards. Every glass surface turns opaque under Reduce Transparency, without blur support and in forced colours.
- **Phone:** the capsule header; a single hero capture; the carousel shows about 1.4 slides.
- **Desktop:** the three-depth hero; the carousel shows about 3.5 slides.
- **Reduce Motion:** the depth stays as static layering; the tilt and smooth scrolling are off.
- **Performance and complexity:** the highest of the three.
  - `backdrop-filter` on up to about 6 visible elements, static and never animated, costs GPU memory and paint on low-end phones.
  - The hero loads two extra captures on desktop.
  - JS is A's plus the carousel buttons.
  - **Risk:** blur over scrolling content repaints each frame on older iPhones and Android phones. Mitigated by the live 24 px blur radius, small areas and the solid fallback.

## 5. LANDING-02 — the progression demo (all three; centerpiece in B)

**Purpose:** *Log training → Understand the result → Know what to do next*, with sample numbers, computed by the real engine.

**Sample:** "Barbell Bench Press · 3 sets · 6–8 reps", a free-weight lift (one history for every gym), three weekly sessions per scenario. Every presentation is labelled **"Example — sample numbers, not your data"**, carries the Pro chip, and says the live Plans title, **"Logging is free. The call is Pro."**

| Scenario (picker) | Hint | Sessions (week 1 → last time) | Engine call | Action (builder) | Why (evidence) |
|---|---|---|---|---|---|
| Progress | All sets at the top, twice | 180 × 8, 8, 8 · 185 × 8, 8, 8 · 185 × 8, 8, 8 | `progress`, which depends on week 1 too: the stall gate compares the e1RM across the last 3 sessions, and 180 → 185 lb is rising. At 185 lb in week 1 the same history is `stalled` · tag Progress | Try 190 lb next time (+5 lb) | 8 reps on every set, 2 sessions running |
| Hold | At the top once | 180 × 8, 8, 8 · 185 × 8, 7, 7 · 185 × 8, 8, 8 | `hold` (`hold_top_once`) · no tag | Stay at 185 lb next time | 8 on every set last time; progress needs 2 sessions running |
| Deload | Below the range, twice | 185 × 8, 8, 7 · 185 × 6, 5, 5 · 185 × 6, 5, 4 | `deload` · tag Deload | Lower the weight next time | A set below 6 reps, 2 sessions running |

**Computation.** `lib/marketing/concepts/progression-demo.ts` builds the engine's `Performance[]` from the inline sample and calls `evaluateReactiveDecision`. It then calls `buildRecommendation` with the read layer's rules:

- the top working set of the latest counted session is the printed weight for a hold;
- `progressLoadIn` gives the Progress weight;
- a deload prints no amount;
- `latestIsLastTime: true`, `when: "next"`, `unit: "lb"`.

It runs on the **server** when a concept renders, so:

- no engine code ships to the browser;
- the standing guard "no page or component evaluates history" holds, because the call is in `lib/` and on sample data only;
- every recommendation sentence still comes only from the builder.

The tag follows the read layer's `toTag`, drawn by the shared `CallTag`. A plain hold has no tag and is named in words.

**Display:**

- Sessions are rows of rep chips. Every session the verdict depended on is marked: the two the rule reads are raised, and on the Progress call the earlier session the e1RM trend check also reads (week 1) has a dashed outline. Each row says which, in words, to screen readers ("read by the call", "read by the trend check", "not read"); the visual key under the rows is decorative.
- On Progress a visible line under the reason says so: "The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall." It is derived from the engine's own condition (`STALL_WINDOW_SESSIONS`), not hand-written per scenario.
- A rep at the top of the range is marked `progressFill` and spoken "the top of 6–8"; a rep below the minimum is marked `deloadFill` and spoken "below 6". In forced colours the marks are solid or dashed borders.
- The result shows the tag (or "Hold" in words), the action with its number in a demo-only **odometer**, and the reason. The odometer is one 0–9 strip per digit, rolls 190 ↔ 185 on a switch, and never on first render.
- **Variants:** in B (`stage`) the three steps are side by side. In A (`compact`) and C (`glass`, with the capsule picker) one result card shows, and the sets sit behind "Show the sets", a native `<details>` whose chevron turns to show it is open.

**Interaction:**

- **Picker:** a native radio group styled as the segmented control. Arrow keys, Tab, touch, mouse and form semantics come from the browser. The radios are uncontrolled (`defaultChecked`), so a choice made before hydration stands and the island adopts it. In forced colours the checked option keeps a `Highlight` outline.
- **Without JS:** the panel for the checked radio shows through `:has(input:checked)`, so the demo works before hydration and with JavaScript off.
- **With JS, on a switch:** the marks settle with a 40 ms stagger, the result cards settle (200 ms), and the odometer rolls (280 ms, set before paint so the new panel never flashes its final digits).
- **Announcement:** a polite live region says, for example, "Example: Progress. Try 190 lb next time (+5 lb). Why: 8 reps on every set, 2 sessions running. The trend check also reads Week 1: the estimated one-rep max rose across the last 3 sessions, so this is not a stall."
- **Reduce Motion:** the switch is instant.
- **Optional:** the demo is never required for signup; the call to action is above and below it.

**Static fallback.** Without `:has` support, the three scenarios render one after another, each with its own title, and the picker is hidden. A screen reader in browse mode reads this version too.

**Proof of accuracy.** `tests/unit/landing-concepts.test.tsx` runs the sample through the real engine and asserts:

- each scenario's state, tag, exact action and exact evidence;
- that each state equals `evaluateReactiveDecision` on the same performances;
- that the odometer split always rejoins to the builder's sentence;
- that the data drives the verdict: one 7 in the last Progress session turns it into a hold, "Stay at 185 lb next time";
- that the Progress call depends on week 1 through the trend check, which the demo shows: week 1 is marked as read by it, and the same history with week 1 at 185 lb is `stalled`.

`tests/unit/landing-concepts-demo-ui.test.tsx` (jsdom) covers:

- the radio group;
- the announcement on a switch and never on first render;
- the odometer roll, and the Reduce Motion path with no roll;
- the compact and glass variants, and the "Show the sets" chevron;
- the no-JS markup with every scenario present;
- a choice made before hydration standing after it;
- the spoken "read by" words on every session row;
- `MotionRoot`'s focus reveal.

## 6. Recommendation

**A hybrid: Concept A as the base, with B's LANDING-02 stage as the centerpiece of "The call". C's floating glass header is an optional extra, and the only glass the hybrid would keep.**

- **A fixes the owner's actual complaint** ("a sequence of disconnected rectangular sections") at the lowest cost. The layered sheets and the photo-to-product curve are layout, not animation, so they survive Reduce Motion, cost nothing on slow phones, and keep the Balanced calm.
- **B's stage is the strongest differentiator** (brief §5: "one of the strongest possible differentiators"), and it is honest: the real engine's verdict on labelled sample numbers. In the hybrid it replaces A's compact demo, with the Exercise capture beside it.
- **C's glass header is optional, and modest in effect.** Glass is for floating chrome only (the design system), and the capsule is the one piece of C that is floating chrome. Said plainly: over the page's plain canvas the capsule reads as nearly solid, so it adds a floating shape more than translucency. The demo's picker stays the solid segmented control in the hybrid.
- **C's full treatment is the most atmospheric but the riskiest.** The three-depth hero, glass rims and many translucent surfaces carry the most risk on low-end devices and against "frosted glass on every card".
- **Not recommended:** B's story line (pleasant, but motion that carries little information) and C's carousel (the captures already appear section by section).

## 7. Measured results

**Method.** `capture.mjs` (Playwright, the Chrome channel) against the pull request's Vercel preview after the review fixes (commit `19f86415`), on 2026-12-17, with a cold cache (a fresh browser context per load). Each page was loaded three times at 390 × 844 with 4× CPU throttling; the run with the median LCP is reported, and all three runs are in `perf.json`. CLS was read at load and again after scrolling the whole page. Long tasks are the PerformanceObserver `longtask` total. JS is the script bytes transferred. The live `/welcome` was measured on the same preview for comparison. An earlier capture at `36c984f8` gave the same picture; the table is the recapture.

| Page | LCP (ms), median (runs) | CLS load / scroll | Long tasks (ms) | JS transferred (KB) | Sideways overflow at 320 / 390 |
|---|---|---|---|---|---|
| Live `/welcome` | 336 (328, 336, 380) | 0 / 0 | 56 (one task) | 277 | not checked |
| A — Cinematic Flow | 348 (348, 348, 388) | 0 / 0 | 56 (one task) | 319 | none / none |
| B — Interactive Product Story | 368 (364, 368, 388) | 0 / 0 | 56 (one task) | 319 | none / none |
| C — Glass & Depth | no LCP entry; hero paint 440 (384, 440, 9,532 cold start) | 0 / 0 | 56 (one task) | 319 | none / none |

**Reading the numbers:**

- **Load cost is the same as the live page within noise.** All three concepts ship identical JavaScript, 42 KB more than the live page (the demo, the reveal observer and the carousel ship to every concept as one bundle; the final page would ship only what the chosen concept uses). Each has one hydration long task of about 56 ms, the same as the live page.
- **Nothing shifts (CLS 0)** for the three concepts and the live page, at load and after scrolling.
- **LCP is within about 30 ms of the live page** for A and B. One cold run per preview can take seconds (the 9.5 s C run is a cold start), which is why the median is reported.
- **C emits no `largest-contentful-paint` entry** in any run. Its hero image paints at about 440 ms by Element Timing (`elementtiming="lc-hero"`), comparable with A and B. The likely cause is that Chrome does not report LCP candidates for content under the hero's 3D transform; if C is chosen this needs a real LCP before the final page ships.
- **Scroll cost is not measured** by these load figures. It is estimated, and the index page says so: lowest in A (one-time transforms), low in B (the demo works only when a sample is picked), and highest in C (translucent blur repaints as content scrolls under it).
- **No sideways overflow** at 320 or 390 px in any concept after the fix.

Screenshots in `assets/concepts/` (from the same recapture):

- `<a|b|c>-<390|1440>-<light|dark>.jpg`;
- `<a|b|c>-390-reduced-motion.jpg`;
- `index-1440-light.jpg` and `index-390-dark.jpg`.

## 8. Not verified by this slice

- No local production build or dev server was run in this slice; every render above is from the Vercel preview.
- Real-device feel: iPhone Safari supports scroll-driven animations from Safari 26, and older iOS shows the static settled state.
- VoiceOver and TalkBack reading of the live region and the radio group.
- Windows High Contrast rendering of the marks, the glass fallback and the picker's checked outline (the CSS is in place and parses; it has not been seen under forced colours).

## Phase 4 microinteraction shortlist (for owner selection)

From the read-only MOTION-03/04 audit of staging `ca5a9829`. Docs only: nothing below is implemented in F2.

**Current state:**

- Neither platform has drag reorder (D52): Plan Builder uses a Reorder mode with Move up / Move down.
  - **Web:** waits for the server, disables the buttons while saving, announces nothing, and drops focus at the ends.
  - **iPhone:** reorders optimistically with a selection haptic and VoiceOver "position n of m", and reverts on a conflict.
- **Motion tools today:**
  - the shared presets in `packages/shared/src/design/motion.ts`; the `ring` preset (400 ms) is unused;
  - on the web, `tw-animate-css` and the landing `Reveal`;
  - on the iPhone, `Animated`, `LayoutAnimation` and `useReduceMotion`; Reanimated and Gesture Handler are installed but unused;
  - no Reduce Transparency hook on the iPhone (`glassSolid` is always used).

**Verdicts:**

- **MOTION-04:** keep the reorder semantics and D52. No drag, physics or lift.
- **MOTION-03:**
  - skip counters (they would animate only on first render);
  - skip the segmented-control indicator (UX-05 risk; at most a 150 ms background fade on the iPhone);
  - skip workout-finish animation (the success haptic already exists);
  - the landing demo's transitions belong to Phase 3.

**Shortlist, in priority order:**

1. **iPhone reorder settle.** A `LayoutAnimation` with the `standard` preset (update-only) before the local reorder in `SessionScreen`, skipped under Reduce Motion (the InvitationCard pattern).
2. **Web reorder accessibility and feedback.**
   - a polite status, "X, position n of m";
   - focus moves to the other arrow when one end disables;
   - optionally, a brief `accentSoft` tint on the moved row, off under Reduce Motion.
3. **Web set-ring growth after a saved set.** The `ring` preset (400 ms) via a stroke-dashoffset transition in `ring.tsx`, only after the save succeeds, drawn at the final value under Reduce Motion.
4. **Optional: iPhone ring growth.** Only after device profiling, with `Animated`, not Reanimated.
