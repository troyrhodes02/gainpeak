# GainPeak 2.0 (Overload 2.0 phase E) — Design Document

**Version:** 1.0
**Pitch Source:** GainPeak 2.0 owner brief ([pitch.md](pitch.md)), program spec ([spec.md](spec.md))
**Focus:** The Round 3 Balanced (`r3a`) visual language in the GainPeak palette, the Today and Active Workout checkpoints, the brand surfaces, and the new UI for pagination, the compact You sections, tour return and the landing photo bands.

> **Status (2026-12-16): E0, in review.** The spec's Resolved Decisions (RD-E-*) bind this document. Where this document corrects a factual detail in one of them, §14 says so and why.

**Sources, in order of authority for visuals:**

1. `docs/design/round3/concepts/r3.js`, the `r3a` entry: the base stylesheet with `VARS.r3a`. `VARIANT_CSS.r3a` is empty, so every Balanced value is in the base CSS. Values below are quoted from it (line numbers refer to that file).
2. The six boards in `docs/design/round3/shots/` (`r3a-today-*`, `r3a-workout-*`, `r3a-workoutKb-*`, light and dark, 780 × 1688, 2× of a 390 × 844 phone).
3. The binding decisions: OD-2, OD-15 and the new OD-17 and OD-18 (README), and RD-E-* (spec).
4. The Layered contract ([../o2-00-design-governance/design.md](../o2-00-design-governance/design.md)) for everything Balanced does not restyle: structure, navigation, the icon map, motion, haptics and accessibility.

The handoff's `lib/harness.js` points at `assets/overload-mark.png` and `ref/c05-today-*.png`, which are not part of the handoff. They only render the preview's mark and the Round 1 close-up comparison, and nothing in this document depends on them.

## 1. Vision

GainPeak is the same precise training instrument the owner accepted in Overload 2.0, wearing its approved identity: the Twin Peak symbol, a charcoal and off-white ground, one blue for action and position, and green for progression. Balanced makes it calmer than Layered: flat cards with one soft shadow, larger radii, lighter titles, sentence-case section headers and no colored light. Every screen keeps the layout, data and behaviour that passed acceptance.

**North star:** *nothing moves, everything settles.*

## 2. Design principles

1. **Restyle, don't rebuild.** Balanced changes tokens and primitives. Layout, order, features and interactions stay as accepted (brief §18). An old preview layout never replaces working functionality.
2. **Quote the source.** Every value Balanced defines comes from `r3.js`. Where the app needs a value the source doesn't have, it comes from the GainPeak palette (RD-E-10 to RD-E-14) or the Layered contract, and this document says which.
3. **No glow (OD-15) wins over the board.** The source's blurred shadows and colored light are not adopted. Selection is an edge, never light.
4. **Blue has two jobs, green has one.** Brand blue `#3B82F6` draws (symbol, rings, segments, charts, focus). The deeper `#2563EB` carries white text. Green means progression and nothing else.
5. **Brand on the outside, Overload on the inside.** Users read GainPeak. Identifiers, packages, storage keys and the `overload-*` skills keep their names (RD-E-60).

## 3. The Balanced rules, extracted from `r3.js`

Each row quotes the `r3a` value, then what GainPeak adopts. "Same" means adopted unchanged apart from the palette mapping in §4.

### 3.1 Variables (`VARS.r3a`, line 89)

| Variable | `r3a` | Layered `r3c` (shipped) | Meaning |
|---|---|---|---|
| `--pad` | 16px | 14px | card inner padding |
| `--gap` | 12px | 10px | gap between cards |
| `--r` | 24px | 20px | card radius |
| `--r2` | 16px | 12px | inner radius (panels, set rows) |
| `--greet` | 24px | 22px | greeting size |
| `--gw` | 300 | 400 | greeting weight |
| `--tw` | 500 | 550 | title weight (session, exercise, block name, section headers) |
| `--sess` | 30px | 28px | session title |
| `--exc` | 23px | 22px | exercise title |
| `--nw` | 450 | 500 | set-entry numeral weight |
| `--big` | 50px | 48px | set-entry numeral size |
| `--rp` | 7px | 6px | exercise row padding on Today |
| `--ls` | −0.025em | −0.02em | title and greeting tracking |

### 3.2 Typography and hierarchy

Base (line 111): `font-family: "Geist"`, 15px, line-height 1.35, letter-spacing −0.005em, `font-variant-numeric: tabular-nums` on the whole screen.

| Element | `r3a` value (line) | GainPeak |
|---|---|---|
| Greeting | 24px / 30px, weight 300, −0.025em, one line; second clause `--tx2` (214–215) | Same. Wraps rather than truncates when text is enlarged (Dynamic Type beats the board's `nowrap`). Desktop 32 / 38 (363). |
| Date in the brand row | 14px, 500, `--tx2` (213) | Same |
| Session title | 30px / 34px, 500, −0.025em (219) | Same |
| Exercise title (workout) | 23px / 28px, 500, −0.022em (285); desktop 26 / 32 (441) | Same |
| Section header on a phone screen | 17px, 500, −0.01em, sentence case ("Goals", "Recent"); link 14px 500 `--acc-tx` (232–233) | Same. Replaces the Layered 12px uppercase label everywhere. |
| Desktop column header | 13px, 500, `--tx2`; link 13px 500 `--acc-tx` (385–386) | Same |
| Block card title | 15px, 500, −0.01em, `--tx`; "Week 4 of 6" 14px 500 `--acc-tx` (159–160); desktop 17px (184) | Same |
| Day cell | weekday 12/500 `--tx2`; date 18/23 500 `--tx`; label 12/500 `--tx2`, −0.035em, planned label `--tx`; rest date `--tx2` 400 (163–167) | Same |
| Body | 15px 400 | Same |
| Exercise name in Today's list | 15.5px, 500, −0.01em (225) | Same |
| Meta, target, hints | 13.5px `--tx2` (220, 226, 286, 291) | Same |
| In-card label ("Goal · Bench Press", "Up next", "This workout") | 12.5px, 500, `--tx2`, sentence case (235, 240, 331, 455) | Same |
| Goal value | 18px, 500 (236); goal sub 13px `--tx2` (237) | Same |
| Trend value | 22px 500 −0.02em, unit 13px 500 `--tx2` (241–242) | Same, in the Spotlight's value line |
| Call text | 15px 600 (152); in the workout panel 16px (289); evidence 13.5 / 18 `--tx2` (290) | Same |
| Set row | set label 13.5/500 `--tx2`, 56px wide; value 18px 500 −0.01em; unit 13.5px 400 `--tx2`; status 13.5/500 (294–297) | Same |
| Current-set header | "Set 2 · Now" 13.5px 600 `--acc-tx`; hint 13.5 `--tx2` (306–308) | Same, sentence case (the Layered uppercase label goes) |
| Set-entry numerals | 50px / 60px, weight 450, −0.04em; unit 15px 500 `--tx2` (312–313) | **46px at 500**, stepping down by length (§6.4, RD-E-40). Weight 450 has no static Geist face on iPhone, so both clients use 500 for parity, as the Layered contract did with 550 → 600. |
| Ring value | 17px 500 −0.02em over 12px 500 `--tx2` (146–147) | Same |
| Primary button | 17px, 600, −0.005em (202) | Same |
| Quiet and secondary buttons | 14px 500 (203, 205) | Same |
| Action labels (Swap, Correct …) | 12.5px 500 `--tx2`, icon `--tx` (327–328) | Same |
| Tab labels | 12px 500 (258) | Same (iPhone: system tab labels) |

**Geist weights.** Balanced uses 300, 400, 500 and 600. The web loads Geist as a variable font, so all are available. The iPhone bundles static faces (`@expo-google-fonts/geist`, 400/500/600 today); E1 adds `Geist_300Light` for the greeting. A new font changes the Expo fingerprint, which E1 needs anyway for the icon and name (RD-E-22).

**Numbers.** Tabular everywhere numbers align (line 112). Weights render as entered, at most two decimals, no trailing zeros.

### 3.3 Spacing and density

- Phone screen padding 16 (209, 273). Cards 16 inner padding, 12 between (VARS).
- Today: brand row 28 tall (212), greeting 6 below it (214), then cards at `--gap`.
- Today's exercise rows: 7px vertical padding with 1px `--edge` dividers, no divider after the last (222–223).
- Recent rows at least 52 tall (246); goal cards 14 / 16 padding (234).
- Workout: position row 40 tall (274); set rows 44 tall, 2 apart (292–293); action row 52 tall (327); Up next padding 12 14 12 18 (329).
- The board fits Start workout, Swap day and Skip workout above the tab bar at 390 × 844. GainPeak's workout card also has Wing-It as a third quiet action (A3) and may be one row taller. That is accepted functionality.

### 3.4 Surfaces, borders, radii, elevation and gradients

| Part | `r3a` (line) | GainPeak |
|---|---|---|
| Canvas | `--g0`, with `--wash` as a background image (110) | `canvas` plus the optional `canvasWash` on tab roots |
| Wash | dark `radial-gradient(110% 42% at 50% -6%, rgba(26,102,255,.10), transparent 60%)` (105); light `110% 40%`, `.09`, 62% (123) | Same shape, in brand blue (`canvasWash`). It is a page tint, not a glow on an element. |
| Card | `background: --c1`, radius `--r` (24), `--shadow` (132) | `surface`, radius 24, `elevation.card`. **No gradient**: `surfaceTop` equals `surface` (RD-E-13). |
| Card shadow, dark | `inset 0 1px 0 --hi, 0 0 0 1px --edge, 0 18px 40px -22px rgba(0,0,0,.85)` (104) | Same: `highlight` inset line, a 1px `cardRing` (= `edge`), one neutral shadow |
| Card shadow, light | `0 0 0 1px --edge, 0 1px 2px rgba(12,18,32,.04), 0 14px 32px -20px rgba(12,18,32,.30)` (122) | Same, with the shadow colour re-based on charcoal |
| Inner panel (recommendation) | `--c2`, radius `--r2` (16), `inset 0 0 0 1px --edge` (288) | `surfaceRaised`, radius 16, inset 1px `edge`. No top highlight (Layered had one). |
| Hero light line | 1px at the top, inset 28 (133); `--toplight` dark `rgba(140,180,255,.55)` centre, light `rgba(1,89,253,.30)` (106, 124) | Kept on exactly three things, as the source draws it: Today's workout card (`.hero` / `.dhero lit-top`, 518, 662), the workout's exercise card (`.exc lit-top`, 617, 728) and the current set (`.cur::after`, inset 24, 305). Nowhere else; the Spotlight gets none (the source draws none on it). In brand blue (`topLight`). |
| Divider in the block card | `1px solid --edge` (171) | Solid (Layered was dashed) |
| List dividers | `1px --edge` (221–222, 246) | Same |
| Glass (floating chrome) | dark `rgba(28,31,38,.72)`, light `rgba(255,255,255,.72)`, `blur(24px) saturate(180%)`, edge `.10` / `rgba(12,18,32,.09)`, shadow `0 16px 36px -18px rgba(0,0,0,.6)` / `0 12px 30px -18px rgba(12,18,32,.30)` (103, 121, 134–135) | Same mechanics; Reduce Transparency uses `glassSolid` (136) |
| Radii | card 24; panel and set row 16; current set `--r2 + 4` = 20 (303); number box 14 (310); day cell 15 (162); steppers and buttons pill (202, 319); chip 16 (323); tab 27 inside a 32 bar (257–258); actions 18 (327); Up next 22 (329); desktop sidebar items 21 (351) | Tokens in §4.3 |
| Glows | `--btn-glow`, `--today-glow`, the blurred third shadow in `--lit`, `.ring-fg` drop-shadow, `.segs .s-current` / `.s-deload` box-shadow, `.dots i.on` box-shadow, `.tab.on` outer glow (101, 107–108, 119, 125–126, 143, 175–176, 259, 278) | **Not adopted (OD-15).** See §3.10. |

### 3.5 Buttons

| Button | `r3a` (line) | GainPeak |
|---|---|---|
| Primary | 52 tall, radius 26, `--acc` fill, white 17/600 text, `--btn-glow` (202) | 52 tall, pill, `primary` (`#2563EB`) fill, `onAccent` text, **no shadow and no inset highlight** (OD-15). Pressed deepens the fill; disabled is `surfaceInset` with `textSecondary` (OD-15). Desktop 48 tall, 16px (372). |
| Log set | 56 tall, radius 28, 17px, value at 500 after a 1px white 35% separator (335–337); above the keyboard 50 tall, radius 25, 16px (343) | Same, minus the glow |
| Quiet | 44 tall, radius 22, 14/500 `--tx2`, icon `--tx2` (203–204) | Same (Swap day, Skip workout, Wing-It, All exercises) |
| Secondary | 44 tall, radius 22, 14/500 `--tx`, `inset 0 0 0 1px --edge2`, icon `--tx2` (205–206) | Same (`edgeStrong` ring). Desktop Finish workout: `--acc-tx` 600 (424). |
| Header capsules | 44 round or padded, glass; Finish 16/600 `--acc-tx` (267–269) | iPhone: native header items. Web: glass capsules. |

### 3.6 Inputs and numeric controls (workout editor)

| Part | `r3a` (line) | GainPeak |
|---|---|---|
| Current set | margin 2 0, padding 10, radius 20; dark `--c2`, light `#fff`; `--lit`; light line on top (303–305) | `surfaceRaised` (dark) / `surface` (light), radius 20, a 1px `accentEdge` ring plus a 4px `selectionHalo` ring (brand at the source's 10% dark / 7% light), no blurred shadow; `topLight` line. **The only element with the 4px ring.** |
| Two fields | `grid-template-columns: 1fr 1fr`, gap 8 (309) | Same. Weight and reps are symmetrical (UX-02). |
| Number box, unfocused | 62 tall, radius 14, margin 0 8 6; no fill; a 1px `--edge2` underline from 22% to 78%, 3px above the bottom (310–311) | Same box size focused and unfocused |
| Number box, focused (`r3a-workoutKb-*`) | dark fill `--c1`, light fill `--c2`; `box-shadow: 0 0 0 1.5px --acc-edge`; underline hidden (314–316) | Fill `surface` (dark) / `surfaceRaised` (light); **a 1.5px `ring` (brand, full strength) outline**, underline hidden. GainPeak uses the full-strength focus colour here, not `accentEdge`, because this outline is the field's focus indicator and must reach 3:1 (A6; `accentEdge` is 2.30:1 dark, 1.85:1 light). |
| Selected text | `--sel`: dark `rgba(26,102,255,.35)`, light `rgba(1,89,253,.18)`, radius 8 (109, 127, 317) | The platform selection in brand blue (web `::selection`; iPhone `selectionColor = brand`, which also tints the caret) |
| Caret | 2px, 46 tall, `--acc` (318) | Platform caret in brand |
| Numerals | 50 / 60, weight 450 (312) | 46 at 500, centred, stepping down by length (§6.4) |
| Unit | 15px 500 `--tx2`, baseline-aligned (313) | Same; "lb" or "kg" (A4c) |
| Stepper capsule | 44 tall, radius 22, dark `--c3`, light `--c2`, inset 1px `--edge`; − / + buttons 44 (319–321) | `surfaceInset` (dark) / `surfaceRaised` (light), same shape |
| Step chip | 32 tall, radius 16, dark `--c4`, light `#fff`, inset 1px `--edge2`, 13.5/600, chevron `--tx2` (323–325) | `surfaceStrong` (dark) / `surface` (light), `edgeStrong` ring |
| Reps middle label | "± 1 rep" 13.5/500 `--tx2` (322) | Same |
| Keyboard open | Log set pinned above the keyboard on `--g0` with a top hairline (342–343); header fade (265) | Same mechanics as shipped (`keep-above-keyboard.ts`, web sticky bar) |

### 3.7 Icons

- The source draws Lucide icons at stroke 1.6 (`SW`, line 12), sizes 14 to 22, with 2 to 2.4 for check and trend glyphs.
- Icon colour follows its text: `--tx2` beside secondary text, `--tx` in the action row, `--acc-tx` beside a selected or done label.
- GainPeak keeps the shipped icon map and strokes (Lucide 1.75 at 20, 2 at 16; SF Symbols regular). The 0.15 stroke difference is not visible at these sizes, and the A1 icon test pins the map. Correct stays the pencil.

### 3.8 Rings, segments, tags and charts

| Part | `r3a` (line) | GainPeak |
|---|---|---|
| Ring | track `--c4`; arc `--acc`, round cap, from 12 o'clock; 0% shows a dot (`.ring-st`) at the start (24–26, 141–143) | Track `surfaceStrong`, arc `brand`, the 0% start dot kept. Today 56 / 4, workout 48 / 3.5, goals 52 / 4. No drop-shadow. |
| Week segments | 6 tall, radius 3, gap 4; future `--c4`; done `--acc` at 42% (light 34%); current `--acc`; deload `--del-seg` (172–178); desktop 8 tall with W1…W6 labels, current label `--acc-tx` 600, deload label `--del-tx` 600 (193–197) | Future `surfaceStrong`, done `brand` at 42% / 34%, current `brand`, deload `deloadSegment`. No glow. |
| Today in the week | solid `--acc`, white text, label 600, radius 15 (168–170) | Solid `primary` (white text 5.17:1), radius 15, no glow, no inset highlight |
| A selected day that isn't today | not on the board | `accentSoft` fill with a 1px `accentEdge` ring; text `text` (the accepted week strip lets the lifter preview another day) |
| Progress tag | 26 tall, radius 13, 13/600, `--prog-bg` / `--prog-tx`, trending-up icon (150) | `progressFill` / `progressText` (green, RD-E-12) |
| Deload tag | 24 tall, radius 12, 13/600, `--del-bg` / `--del-tx`, `inset 0 0 0 1px rgba(217,154,43,.28)` (179) | Same, the amber ring kept (it is an edge, not light) |
| Change chip | 13/600 `--prog-tx` on `--prog-bg`, radius 12 (243) | Same pair. A falling or flat change keeps the deload pair (Layered rule). |
| Goal bar (desktop) | 6 tall, track `--c4`, fill `--acc` (391–392) | `surfaceStrong` / `brand` |
| Chart line | 2.25 wide; dark `--acc-tx`, light `--acc` (402–403) | `brand` in both themes (RD-E-10; 4.73:1 on the dark card) |
| Chart area | `--acc` from 22% (light 10%) to 0 (406–408) | `brand`, same stops |
| Grid and axis | grid 1px `--edge2`; axis 12px `--tx2` (400–401) | `edgeStrong`; `textSecondary` |
| Last point | r 4.5 `--acc`, 2px `--c1` stroke, halo r 10 `--acc` at 20% (404–405) | `brand`, `surface` stroke, the flat 20% halo kept (a filled circle, not blur; the Layered sparkline had it) |
| Exercise dots | 6px; current 18 wide `--acc` (277–278) | Current `brand`, no glow |

### 3.9 Light and dark differences in the source

Beyond the palette, `r3a` changes these per theme. GainPeak keeps every one:

- Card shadow: dark has the inset highlight; light has a two-step neutral shadow (104, 122).
- Current set: dark `--c2`, light white (303–304). Focused number box: dark `--c1`, light `--c2` (314–315).
- Stepper capsule: dark `--c3`, light `--c2`. Step chip: dark `--c4`, light white (319–324).
- Done week segments: 42% dark, 34% light (174, 178).
- Chart line: dark `--acc-tx`, light `--acc` (402–403); area 22% dark, 10% light (406–407). GainPeak draws brand in both (RD-E-10).
- Ring drop-shadow and segment and dot glows are dark-only in the source (143–144, 177, 279). GainPeak removes them in both.
- Desktop sidebar: dark `--c1`, light `#fafbfd` (347–348). GainPeak: `surface` in both. Its active item is the tab bar's `accentSoft` + `accentText` selection, not the source's raised fill (RD-E-27).
- Glass shadow and highlight differ (134–135).

### 3.10 Where OD-15 overrides the source

| Source | Line | What GainPeak does |
|---|---|---|
| `--btn-glow` on `.btn-p` and Log set | 107, 125, 202 | Flat `primary` fill, no shadow, no inset highlight |
| `--today-glow` and the inset highlight on today's cell (also desktop) | 108, 126, 168, 188 | Flat `primary` fill |
| `--lit` third shadow (`0 14px 36px -14px rgba(26,102,255,.55)`) on the current set, desktop sidebar item, rail item and exercise-list item | 101, 119, 303, 353, 416, 434 | Current set: only the 1px `accentEdge` ring and the 4px `selectionHalo` ring remain. Desktop sidebar and rail items: the tab bar's selection, `accentSoft` with `accentText` on icon and label, no ring (RD-E-27). Exercise-list items: their `surfaceRaised` fill only, no ring |
| `.ring-fg` `drop-shadow(0 0 4px rgba(26,102,255,.65))` | 143 | No filter |
| `.segs .s-current` `0 0 10px` and `.s-deload` `0 0 8px` | 175–176 | No shadow |
| `.dots i.on` `0 0 8px` | 278 | No shadow |
| `.tab.on` `0 0 18px -6px rgba(26,102,255,.6)` | 259 | Selected tab: `accentSoft` fill and `accentText` only (web); system tab bar on iPhone |

## 4. GainPeak tokens (proposed for `packages/shared/src/design/tokens.ts`)

Implemented in E1. The web's `globals.css`, the native theme and `splash.ts` follow, and the parity and contrast tests gate it. Hex with an alpha suffix (`#RRGGBBAA`) works on both clients.

### 4.1 Colours

| Token | Dark | Light | From |
|---|---|---|---|
| `canvas` | `#101114` | `#f5f5f5` | Palette charcoal / off-white (RD-E-13) |
| `canvasWash` | `#3b82f61a` | `#3b82f617` | Source wash 10% / 9%, in brand (RD-E-10) |
| `surface` | `#181a1f` | `#ffffff` | RD-E-13 |
| `surfaceTop` | `#181a1f` | `#ffffff` | = `surface` (no card gradient) |
| `surfaceRaised` | `#202228` | `#f7f7f8` | RD-E-13 |
| `surfaceInset` | `#282b31` | `#efeff1` | RD-E-13 |
| `surfaceStrong` | `#31343b` | `#e4e4e7` | RD-E-13 |
| `edge` | `#ffffff14` | `#10111414` | Source 8%, light re-based on charcoal |
| `edgeStrong` | `#ffffff21` | `#1011141f` | Source 13% / 12% |
| `cardRing` | `#ffffff14` | `#10111414` | = `edge` (the source card ring is `--edge`) |
| `inputEdge` | `#707989` | `#808999` | Shipped values; pass 3:1 on the new surfaces (§4.5) |
| `highlight` | `#ffffff0f` | `#ffffffff` | Source `--hi` |
| `text` (shadcn `foreground`) | `#f5f5f5` | `#101114` | Palette (RD-E-13) |
| `textSecondary` | `#9aa3b2` | `#566074` | Source `--tx2` (RD-E-13) |
| `scrim` | `#000000a6` | `#10111466` | Shipped, light re-based |
| **`brand`** (new) | `#3b82f6` | `#3b82f6` | Palette primary blue (RD-E-10). Never under text. |
| `accent` (shadcn `primary`) | `#2563eb` | `#2563eb` | RD-E-11 |
| `onAccent` (`primaryForeground`) | `#ffffff` | `#ffffff` | |
| `accentText` | `#60a5fa` | **`#1d4ed8`** | RD-E-11, **light nudged** from `#2563eb` (§4.5) |
| `accentSoft` | `#3b82f629` | `#3b82f614` | brand at 16% / 8% (RD-E-10) |
| `accentEdge` | `#3b82f68c` | `#3b82f680` | brand at 55% / 50% (RD-E-10) |
| `ring` (focus) | `#3b82f6` | `#3b82f6` | brand (RD-E-10) |
| `topLight` | `#3b82f68c` | `#3b82f64d` | brand at the source's centre alphas: dark `.55` (`8c`), light `.30` (`4d`) |
| `selectionHalo` (new) | `#3b82f61a` | `#3b82f612` | brand at the source's `--lit` 4px ring: 10% dark, 7% light. The current set only |
| `progressText` | `#22c55e` | **`#166534`** | RD-E-12, **light nudged** from `#15803d` (§4.5) |
| `progressFill` | `#22c55e24` | `#22c55e1f` | green at 14% / 12% over the surface it sits on (RD-E-12) |
| `deloadText` / `deloadFill` | `#f2bf66` / `#3a2c10` | `#8a5a0b` / `#fcf1da` | Source `--del-*`, unchanged |
| `deloadSegment` | `#d99a2b` | `#d99a2b` | Source `--del-seg` |
| `recordText` / `recordFill` | `#60a5fa` / `#3b82f629` | `#1d4ed8` / `#3b82f614` | = `accentText` / `accentSoft` (records stay blue, RD-E-12) |
| `destructive` | `#e5484d` | `#b42318` | Shipped |
| `destructiveText` | `#f07478` | `#b42318` | Shipped |
| `onDestructive` | `#101114` | `#ffffff` | Dark re-based on the new canvas |
| `attention` (`status-colors.ts`) | `#e0a33a` | `#a15c00` | Shipped |
| `glass` | `#1c1e24b8` | `#ffffffb8` | Source 72%, dark re-based on the GainPeak ladder |
| `glassSolid` | `#1c1e24` | `#ffffff` | Between `surface` and `surfaceRaised`, as the source's `#1c1f26` is |
| `glassEdge` | `#ffffff1a` | `#10111417` | Source 10% / 9% |
| shadcn `popover` | = `surfaceRaised` | = `surface` | Shipped mapping |

`splash.ts`: light `#f5f5f5`, dark `#101114` (RD-E-14). `THEME_COLORS` and the manifest use the canvases.

**On the surface ladder.** Translating `r3a`'s own steps (`#0d0f13` → `#171a20` → `#1f232b` → `#272c35` → `#30353f`) onto `#101114` would give `#1a1c21`, `#22252c`, `#2a2e36` and `#333740`, which carry the source's blue cast. RD-E-13's values are a little closer together and more neutral, which suits the near-neutral charcoal. Both pass every pair; this document uses RD-E-13's.

### 4.2 Type roles

| Role | Size / line | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 46 / 52 | 500 | −0.04em | Set-entry numerals (steps down by length, §6.4) |
| `title1` | 30 / 34 | 500 | −0.025em | Session name, tab-root titles |
| `title2` | 23 / 28 | 500 | −0.022em | Exercise name on the workout card, profile name |
| `greeting` | 24 / 30 | 300 | −0.025em | Today greeting (desktop 32 / 38) |
| `sectionTitle` (new) | 17 / 22 | 500 | −0.01em | Section headers on screens ("Goals", "Recent", "Blocks"), sentence case |
| `headline` | 17 / 22 | 600 | −0.005em | Primary button, sheet titles |
| `setValue` (new) | 18 / 22 | 500 | −0.01em | Weight and reps in set rows; unit at `caption` |
| `body` | 15 / 20 | 400 | −0.005em | Default text |
| `bodyStrong` | 15 / 20 | 500 | −0.01em | Row titles, exercise names (Today's list may use 15.5) |
| `callout` | 14 / 20 | 400 | 0 | Evidence, notes, quiet buttons at 500 |
| `caption` | 13.5 / 18 | 400 | 0 | Meta, targets, set labels, hints |
| `label` | 12.5 / 16 | 500 | 0 | In-card labels, sentence case, `textSecondary`. **No longer uppercase.** |
| `tab` | 12 / 14 | 500 | 0 | Tab and rail labels |

### 4.3 Shape, size and elevation

| Token | Value | From |
|---|---|---|
| `radius.card` | 24 | `--r` |
| `radius.panel` | 16 | `--r2` (inner panels, set rows) |
| `radius.editor` (new) | 20 | `--r2 + 4` (the current set) |
| `radius.field` (new) | 14 | number box |
| `radius.control` | 12 | shipped (generic inputs) |
| `radius.sheet` | 28 | shipped |
| `radius.full` | pill | buttons, chips, steppers, tags |
| Card padding / gap | 16 / 12 | `--pad` / `--gap` |
| `controlHeight.logSet` (new) | 56 (50 above the keyboard) | `.log`, `.kb-log` |
| `controlHeight.xl` / `md` | 52 / 44 | unchanged |
| `elevation.card`, dark | `0 18 40 −22 #000000d9`, plus the 1px `cardRing` and inset `highlight` | source line 104 |
| `elevation.card`, light | `0 1 2 0 #1011140a`, `0 14 32 −20 #1011144d`, plus the 1px `cardRing` | source line 122 |
| `elevation.float`, dark / light | `0 16 36 −18 #00000099` / `0 12 30 −18 #1011144d` | source lines 134–135 |

The iPhone keeps using the last, largest shadow of each list (`elevationStyle`). The card's SVG gradient in `apps/mobile/src/ui/Surface.tsx` goes away (top equals bottom), as does the web `layered-card` gradient.

### 4.4 Brand-token rules

- `brand` is for marks and drawn data only: the symbol, rings, week segments, chart lines and points, the current exercise dot, focus outlines (`ring`), and the tints derived from it (`accentSoft`, `accentEdge`, `selectionHalo`, `topLight`, `canvasWash`). It is not a tab underline: the active tab is `accentSoft` with `accentText`.
- Text never sits on `brand` (white on it is 3.68:1). A filled control with a label is `primary` (`#2563eb`).
- Blue text is `accentText`. Green text is `progressText`, only for progression and positive change. Amber and red keep their meanings.
- No new blue or green beyond these tokens (brief §2). The two nudges in §4.5 are the next shades of the same families.

### 4.5 Contrast (WCAG 2.x, computed with `contrast.ts`)

Computed on 2026-12-16 by running the shipped `contrastRatio` over the table above, for every pair in `TEXT_PAIRS` and `UI_PAIRS` plus the GainPeak-specific pairs. Translucent backgrounds are composited over the surface named.

**Nudges.** Two RD values fail pairs the existing contrast test already checks:

| Token | RD value | Fails | Nudged | Now |
|---|---|---|---|---|
| light `accentText` (and `recordText`) | `#2563eb` | on `accentSoft` over canvas 4.35, over raised 4.43 (the Pro note pairs); on `surfaceInset` 4.50 (at the limit) | `#1d4ed8` | 5.64, 5.75, 5.84 |
| light `progressText` | `#15803d` | on `progressFill` over raised 4.25, over canvas 4.17 (the tag in the recommendation panel) | `#166534` | 6.04, 5.93 |

Reducing the fills to 6% and 10% instead was tried and still fails (4.44 and 4.24). `primary` stays `#2563eb` (white on it 5.17).

**Text pairs (minimum 4.5):**

| Pair | Dark | Light |
|---|---|---|
| `text` on canvas / surface / raised / inset | 17.32 / 15.97 / 14.58 / 13.01 | 17.32 / 18.88 / 17.63 / 16.44 |
| `textSecondary` on canvas / surface / raised / inset | 7.42 / 6.84 / 6.25 / 5.58 | 5.80 / 6.32 / 5.91 / 5.51 |
| `accentText` on canvas / surface / raised / inset | 7.43 / 6.85 / 6.25 / 5.58 | 6.15 / 6.70 / 6.26 / 5.84 |
| `destructiveText` on canvas / surface / raised / inset | 6.72 / 6.20 / 5.66 / 5.05 | 6.03 / 6.57 / 6.14 / 5.72 |
| `onAccent` on `primary` | 5.17 | 5.17 |
| `onDestructive` on `destructive` | 4.82 | 6.57 |
| `progressText` on `progressFill` over surface / raised / canvas | 6.03 / 5.46 / 6.69 | 6.43 / 6.04 / 5.93 |
| `deloadText` on `deloadFill` | 8.02 | 5.28 |
| `recordText` on `recordFill` over surface / raised / canvas | 5.58 / 5.13 / 6.19 | 6.13 / 5.75 / 5.64 |
| `accentText` on `accentSoft` over surface / raised / canvas | 5.58 / 5.13 / 6.19 | 6.13 / 5.75 / 5.64 |
| `text` on `accentSoft` over surface / canvas | 13.02 / 14.44 | 17.26 / 15.90 |
| `textSecondary` on `accentSoft` over surface / raised / canvas | 5.58 / 5.13 / 6.19 | 5.78 / 5.42 / 5.32 |
| `text` / `textSecondary` on `glassSolid` | 15.28 / 6.55 | 18.88 / 6.32 |
| `attention` on surface | 7.85 | 5.19 |
| `attention` on canvas | 8.51 | 4.76 |

**Non-text pairs (minimum 3):**

| Pair | Dark | Light |
|---|---|---|
| `ring` (= `brand`) on canvas / surface / raised | 5.13 / 4.73 / 4.32 | 3.37 / 3.68 / 3.44 |
| `primary` on surface / raised (today cell, buttons) | 3.37 / 3.08 | 5.17 / 4.83 |
| `accentText` on raised | 6.25 | 6.26 |
| `inputEdge` on surface / raised / canvas / inset | 3.97 / 3.62 / 4.30 / 3.23 | 3.53 / 3.29 / 3.23 / 3.07 |
| `brand` arc on `surfaceStrong` track | 3.39 | 2.90 |

**Pinned assertions that flip in E1.** These tests pin today's Layered values; E1 rewrites each one deliberately, with its new value and reason, rather than letting it fail or deleting it:

| Test | Assertion today | With the GainPeak tokens | E1 action |
|---|---|---|---|
| `apps/web/tests/unit/layered-design-system.test.ts` | "the lowest approved text pair is white on the dark accent (4.79:1)" | white on `primary` is 5.17 in both themes | Re-pin at 5.17 and re-word |
| `layered-design-system.test.ts`, `EXEMPT` | `ring` on `surfaceInset` is below 3 somewhere | `brand` on `surfaceInset` passes: 3.86 dark, 3.20 light | Remove the exemption (the "below its bar somewhere" check would fail) and add the pair to `UI_PAIRS` if wanted |
| `apps/web/tests/unit/web-accessibility-guards.test.ts` | `ring` on the web `accent` hover fill (= `surfaceInset`) in dark is below 3, `toBeCloseTo(2.93)` | 3.86 | Flip to "holds 3:1" and re-pin |
| `web-accessibility-guards.test.ts` | `ring` on `popover` in dark `toBeCloseTo(3.29)` (and the test title's "3.29 dark, 5.46 light") | 4.32 dark, 3.68 light | Re-pin and re-title |
| `web-accessibility-guards.test.ts` | `ring` on `accentSoft` over a dark `surfaceTop` is below 3 (2.78) | 3.86 | Flip to "holds 3:1" |
| `apps/web/tests/unit/contrast-mode.test.ts` | the increased-contrast hex list and `textSecondary` on raised (6.59 light, 6.81 dark) | derived from the new palette | Recompute and re-pin |
| `apps/web/tests/unit/layered-design-system.test.ts` `EXEMPT` `ring` at 50% on canvas, `accentEdge` pairs | still below 3 | unchanged | Keep |

`apps/mobile/tests/button-contrast.test.tsx` ("the old dark accent really failed as text") still holds: `primary` as text on the dark canvas is 3.37.

**Exempt by the shipped rule (meaning also carried in text, Layered §2.4):** the ring arc against its own track in light (2.90; the "1 of 3" label carries it), `accentEdge` on the current set (2.30 / 1.85; "Set 2 · Now" carries it), and the week segments. White on `brand` is 3.68, which is why `brand` never carries text.

## 5. Today checkpoint (brief §5.4)

**References:** `docs/design/round3/shots/r3a-today-dark.png`, `r3a-today-light.png`. **Status:** implemented in E2 on both clients.

### 5.1 Components that change

| Client | File | Change |
|---|---|---|
| Web | `apps/web/src/app/(app)/page.tsx` | No structural change. Section order stays. |
| Web | `components/today/today-header.tsx` | `OverloadLockup` → `GainPeakLockup` mark (E1); date 14/500; greeting 24/30 weight 300, −0.025em (desktop 32/38) |
| Web | `components/logging/this-week-strip.tsx` (the block card) | Title 15/500 sentence case (was the 12 px uppercase label); "Week N of M" 14/500 `accentText`; day cells 12 / 18 / 12, radius 15; today flat `primary`; selected-not-today `accentSoft` + `accentEdge`; divider solid (line 252 is `border-dashed` today); segments per §3.8; Deload tag with its amber ring |
| Web | `components/today/workout-card.tsx` | Title 30/34 at 500 (was 28/34 at 600, line 77); gym line 14/500 `accentText`; meta 13.5; ring 56/4 on `surfaceStrong` / `brand`; exercise rows 15.5/500 with 13.5 targets; flat primary Start; quiet actions 44 / 14 |
| Web | `components/today/spotlight.tsx`, `spotlight-sparkline.tsx` | Section header "Progress" in `sectionTitle`; the uppercase eyebrow becomes a 12.5/500 label; value 22/500 with a 13 unit (the trend card's rhythm); chart per §3.8 |
| Web | `components/today/today-goals.tsx`, `today-recent.tsx` | `sectionTitle` headers with 14/500 links; goal card ring 52/4, label 12.5, value 18/500, sub 13; recent rows 52 tall |
| Web | `components/today/invitation-card.tsx`, `logging/unfinished-workouts.tsx`, `logging/wing-it-today.tsx`, `logging/missed-day-prompt.tsx` | Balanced card, buttons and type only |
| Web primitives | `components/layered/card.tsx`, `section-label.tsx`, `ring.tsx`, `tag.tsx`, `components/ui/button.tsx`, `app/globals.css` utilities (`layered-card`, `layered-panel`) | Radius 24, no gradient, `cardRing` = edge, Balanced shadows; `SectionLabel` gains the sentence-case `sectionTitle` form and the 12.5 label form; ring track and arc; tag sizes |
| iPhone | `apps/mobile/src/today/TodayHeader.tsx` | Mark image → `assets/brand/gainpeak-mark.png` (E1), accessibility label "GainPeak"; greeting at 300 |
| iPhone | `src/today/WeekSchedule.tsx` (the block card) | As the web block card; `borderStyle: "dashed"` (line 252) becomes solid |
| iPhone | `src/today/TodayView.tsx`, `quiet-actions.tsx` | Workout card as the web; flat primary |
| iPhone | `src/today/Spotlight.tsx`, `TodaySections.tsx` | Section headers, value line, chart; no `topLight` line (the source draws none on it, §3.4) |
| iPhone | `src/today/InvitationCard.tsx`, `UnfinishedWorkouts.tsx`, `WingItSection.tsx` | Tokens only |
| iPhone primitives | `src/ui/Surface.tsx`, `SectionLabel.tsx`, `Ring.tsx`, `Text.tsx`, `Button.tsx`, `theme.ts` | As the web primitives; `Surface` drops its SVG gradient |

### 5.2 Tokens and primitives to adjust

`tokens.ts` (§4), `splash.ts`, `status-colors.ts` (unchanged values), `globals.css`, `theme.ts`, `contrast.ts` (add the `brand` pairs and the GainPeak pairs in §4.5), and the primitives above. The type-role and radius additions (`sectionTitle`, `setValue`, `radius.editor`, `radius.field`, `controlHeight.logSet`) land with them.

### 5.3 Layout differences between the board and the current app

| Board (`r3a-today-*`) | Current app | Decision |
|---|---|---|
| Square 22 px Overload mark | The GainPeak symbol is wide (818 × 456 ink) | Mark sized by height: 14 tall (≈ 25 wide) in the brand row (RD-E-23) |
| Greeting on one line (`nowrap`) | Wraps with `text-balance` | Keep wrapping: one line at default sizes, never truncated at larger text |
| Section headers 17 px sentence case | 12 px uppercase labels | Adopt the board |
| Order: block, workout, **Goals, then the e1RM trend card**, Recent | Block, workout, **Progress Spotlight**, Goals, Recent (OD-6, A3) | Keep the accepted order. The Spotlight takes the trend card's visual rhythm. |
| Two quiet actions (Swap day, Skip workout) | Three, with Wing-It (A3) | Keep three |
| Solid divider in the block card | Dashed | Adopt the board |
| Today cell with glow | Flat (OD-15) | Flat |
| Tab bar: floating glass, 64 tall, selected `accentSoft` | Web phone: same mechanics; iPhone: system `NativeTabs` | Keep; web adopts the Balanced selected tab without glow |
| Pinned glass header on scroll (`todayScrolled`, not in the shots) | Not built | Not adopted (no board in the handoff shots) |

### 5.4 Current features absent from the board, which stay

Progress Spotlight (all states, including Free and plan-check-failed), the one-time GainPeak 2.0 invitation card, unfinished earlier workouts, Wing-It (quiet action or section), rest-day, in-progress (Resume), finished-day and no-active-block states, the missed-day prompt, cardio cards, session goal rows, the week strip's day selection and its preview of another day, the schedule dialogs, contextual help ("?") and tour anchors, the Pro note and fail-closed states, and the desktop three-column layout (`p3w-dToday-*`).

### 5.5 Genuine conflicts

1. **Glows** (§3.10): OD-15 wins.
2. **Greeting weight 300 on iPhone** needs a bundled face: added in E1 with the new development build.
3. **Numeral weight 450** has no static iPhone face: 500 on both clients.
4. **One-line greeting vs Dynamic Type:** text size wins.
5. **The trend card** is replaced by the Spotlight (accepted OD-6 feature), not added beside it.

## 6. Active Workout checkpoint (brief §5.5)

**References:** `r3a-workout-dark.png`, `r3a-workout-light.png`, `r3a-workoutKb-dark.png`, `r3a-workoutKb-light.png`. **Status:** E2, both clients, with UX-02 and UX-03.

### 6.1 Components that change

| Client | File | Change |
|---|---|---|
| Web | `components/logging/workout-runner.tsx` | Header (16/600 title, 13 meta, Finish in `accentText`), position row (dots, "Exercise 1 of 4" 13/500, All exercises quiet button), pinned Log set (56, radius 28, value after a 35% white separator) |
| Web | `components/logging/exercise-card.tsx` | Card radius 24 with `topLight`; title 23/28 at 500; target 13.5; ring 48/3.5; recommendation panel per §3.4; Last time line; set rows per §3.2; the current-set editor per §3.6; the number fields (`SET_FIELD_FRAME`, line 145; inputs at lines 781 and 862); **UX-02** and **UX-03** below |
| Web | `components/workout/set-steppers.tsx`, `exercise-actions.tsx`, `all-exercises-sheet.tsx`, `added-tag.tsx` | Stepper capsule and step chip per §3.6; actions 52 tall with 12.5 labels |
| iPhone | `apps/mobile/src/workout/WorkoutScreen.tsx` | Header items, pager row, Up next (line 755 on), pinned Log set |
| iPhone | `src/workout/ExerciseCard.tsx` | As the web card; `NumberField` (lines 1230–1310) for **UX-02**; the upcoming-row "Next" (lines 295–298 and 1051–1055) for **UX-03** |
| iPhone | `src/workout/StepChip.tsx`, `ExerciseActionsRow.tsx`, `AllExercisesSheet.tsx`, `keep-above-keyboard.ts` | Shapes and tokens; keyboard behaviour unchanged |

### 6.2 Layout differences between the boards and the current app

| Board | Current app | Decision |
|---|---|---|
| "Set 2 · Now" sentence case | Uppercase tracked label (web line 750) | Adopt the board |
| Upcoming row ends in "Next" | Same on both clients | **Removed (UX-03, RD-E-41)** |
| Focused number box with a fill and outline | Web: an accent underline only; iPhone: a 2 pt `ring` border that appears on focus | Adopt the board's box, with the full-strength `ring` outline (§3.6) |
| Numerals 50 / 450 | Web 44 / 52 at 600; iPhone `display` 48 / 56 at 500 | 46 at 500, stepped down by length (§6.4) |
| "lb" | Web upcoming row prints "lbs" | "lb" (A4c RD-U13) |
| A peek of the next card at the right edge (`.peek`) | Not drawn | Optional in E2; it is a hint, not an approved detail (OD-2) |
| Two clients drawn identically | Accepted desktop workout: list beside the card | Desktop keeps its layout; Balanced tokens only |

Current features absent from the boards, which stay: Wing-It workouts, added-exercise tag, Edit planned sets, RIR picker, the skipped-exercise state, the end-of-workout note, the in-workout contextual help sheet, Previous / Next VoiceOver actions and desktop arrow keys, the missed-workout and Finish confirmations, the Pro note in the call panel.

### 6.3 UX-03 against the current code (RD-E-41)

- **Web:** `exercise-card.tsx`, the non-current row (lines 695–718) renders `<span aria-hidden className="text-[15px]">Next</span>`. Remove that span. Keep `<span className="sr-only">not logged yet</span>`. The row keeps its offered value ("185 lb × –").
- **iPhone:** `ExerciseCard.tsx` lines 1051–1055 render `Next` when `s.setNumber === nextRow`. Remove it, and remove the now unused `nextRow` (lines 295–298).
- **Untouched:** the keypad bar's "Next" (`barAction`, line 883), which moves focus from weight to reps; Up next; next-exercise navigation; Log set; Finish.

### 6.4 UX-02 against the current code (RD-E-40)

**Why the numerals sit high and jump today.**

- **iPhone** (`NumberField`): the row is `alignItems: "baseline"` in a `minHeight: 64` box, and the `TextInput` carries `lineHeight: 56` for a 48 pt font. A single-line iOS text field adds the extra line height unevenly, so the glyphs ride high in the box. On focus, `borderWidth` goes from 0 to 2 and `borderBottomWidth` from 1 to 2, so the content moves 2 pt sideways and the box grows 1 pt.
- **Web** (`SET_FIELD_FRAME`): `items-baseline` with a bottom border that goes from 1 px to 2 px while padding drops from 4 px to 3 px. It doesn't shift, but it has no focused box, so it doesn't match `r3a-workoutKb-*`.

**The rule for both clients.**

1. **One box.** The number box is 62 tall, radius 14, focused or not. Its outline is always 1.5 wide: transparent when unfocused, `ring` when focused (only the colour changes). The unfocused underline is a separate 1 px `edgeStrong` line from 22% to 78%, 3 above the bottom, hidden on focus. The fill changes colour only. Nothing changes size, so nothing moves.
2. **Centred.** Number and unit sit in an inner row aligned on their baseline, and that row is centred vertically in the box. iPhone: the `TextInput` has no `lineHeight` and `paddingVertical: 0` (`includeFontPadding` is Android-only); web: the input's line box equals its font size.
3. **Symmetrical.** Weight and reps use the same box, size and centring. The two columns are equal (`1fr 1fr`); the web's `1.15fr / 1fr` goes.
4. **Size by length.** The numeral is 46 for values up to 4 characters ("185", "1000"). Longer values step down so the whole value and its unit always fit: about 40 at 5 characters ("102.5"), 34 at 6 ("102.25"), 30 at 7 ("9999.99"). The exact steps are measured in E2 at 390 pt and pinned by a test. Typing never clips or scrolls the value.
5. **Larger text.** Dynamic Type and browser zoom scale the size up to a cap of 1.3×. Past the cap the box grows taller rather than clipping.
6. **Keyboard.** Weight is a decimal pad, reps a number pad, with the accessory bar (Next on weight, Done). Log set stays above the keyboard. Selecting the value on focus is unchanged.

**Why not 44 to 46 for every value.** At 390 pt the field's content box is about 130 pt wide (358 card − 10 pager gap − 28 card padding − 20 editor padding − 8 column gap, halved, − 16 margins). In Geist 500 tabular figures with −0.04em tracking, "9999.99" plus " lb" is about 195 pt at 46 pt. It only fits at about 30 pt. §14 records this correction.

### 6.5 Genuine conflicts

1. Glows on Log set, the current set, the ring and the dots: OD-15 wins.
2. The board's upcoming "Next": UX-03 wins.
3. The board's `accentEdge` focus outline: the full-strength `ring` is used for 3:1 (A6).
4. 50 pt numerals: UX-02 wins.

## 7. Other screens (brief §5.6)

There is no Balanced board for these screens. They take the Balanced tokens and primitives, conservatively, and **no screen claims reference fidelity** it doesn't have. Their structure stays as accepted against the Layered boards (`o2-00-design-governance/assets/reference/p3*-*`), which remain the layout references.

Rules, in order:

1. **Cards and panels** become the Balanced card (radius 24, flat, one shadow, `edge` ring) and panel (raised, inset `edge`, no highlight).
2. **Uppercase section labels** become `sectionTitle` on screens and `label` (12.5 sentence case) inside cards. Segmented controls, tags and buttons keep their own text.
3. **Dashed dividers** become solid `edge` lines.
4. **Selection** is the `accentSoft` fill, with a 1px `accentEdge` ring on selectable tiles and days; the active tab is `accentSoft` with `accentText` and no ring. Only the current set carries the extra 4px `selectionHalo` ring. Keyboard focus keeps the A6 2px `ring` outline; the focused number field is the 1.5px full-strength `ring` (§3.6).
5. **Buttons** follow §3.5; nothing glows.
6. **Charts** follow §3.8 (Recharts on the web, SVG on iPhone).
7. **Light lines** (`topLight`) appear only on Today's workout card, the workout's exercise card and the current set (§3.4). The Spotlight and every other card lose them.
8. **Density** follows §3.3: 16 padding, 12 between cards, 52-tall rows.

Screens: History (Workouts, Calendar, Exercises; exercise detail and records), Plan and the plan builder, Goals, You and the profile, Friends and friend profiles, Shared, Settings, Help (articles, search, tours), workout summaries and Edit workout, Plan & access and billing, auth pages, admin (utilitarian), the progress-card composer, and the marketing components.

**Desktop layouts are preserved.** The 248 px sidebar, the tablet rail, the two- and three-column grids, list and detail, and page title rows all stay as accepted. They take Balanced tokens only: the sidebar on `surface` with a `cardRing` edge, the active item (sidebar and rail) the same selection as the tab bar, an `accentSoft` fill with `accentText` on its icon and label (no ring; OD-15 removes the source's `--lit`; RD-E-27 keeps the accepted A5 desktop look instead of the source's raised fill), and the GainPeak lockup. The source's 236 px desktop sidebar (line 346) is not adopted.

## 8. Brand surfaces (RD-E-20 to RD-E-23)

Every asset is derived by `scripts/brand/derive-assets.mjs` from `docs/rebrand/gainpeak/source/gainpeak-symbol-master.svg` (1024 × 1024 artboard, one path, fill `#3B82F6`, ink 818 × 456 at 112, 282). The symbol is placed by its ink box, never the artboard, and never recoloured, redrawn or given an effect.

| Surface | Design |
|---|---|
| **Lockup** (`GainPeakLockup`) | The mark sized by height, then "GainPeak" in live Geist, `text` colour. Sidebar: mark 16 tall, word 17 / 600 / −0.015em, gap 10 (source `.sb-brand`, line 349). Marketing header: mark 18 tall, word 18 / 600. Auth card: mark 28 tall, word 24 / 600. The mark alone carries `alt="GainPeak"`; beside the word it is decorative. |
| **Today brand row** | Mark 14 tall (≈ 25 wide), gap 10, then the date (§5.3) |
| **Tablet rail and desktop workout rail** | Mark 16 tall, centred, labelled "GainPeak" |
| **iPhone app icon** | 1024 opaque, `#101114`, symbol ink at 62% of the width, centred on its ink box and lifted 2%; no corners, glow or text. Dark variant: the symbol on transparent; tinted: greyscale on transparent (`ios.icon: { light, dark, tinted }`) |
| **Splash** | `gainpeak-splash.png`, the trimmed symbol on transparent at `imageWidth` 96, on `#f5f5f5` / `#101114` |
| **In-app mark (iPhone)** | `gainpeak-mark.png`, separate from the splash so it can change by OTA |
| **Favicon** | `favicon.ico` 16 / 32 / 48 and `icon.svg`, the symbol alone on transparent. At 16 px the symbol keeps its two peaks; hand-tuning, if needed, is pixel snapping only, never a shape change. |
| **Apple touch icon** | 180 opaque, the iPhone icon composition |
| **Manifest** | 192 and 512 opaque tiles, a 512 maskable with the symbol inside the central 80% circle; `theme_color` and `background_color` from the canvases |
| **Progress cards** | The shared renderer draws the mark and "GainPeak" in Geist where it drew the Overload mark and word. Layout, stats and privacy are unchanged. |
| **OG image** | Recomposed last (E9) from the lockup and a real staging capture, 1200 × 630 |

## 9. Landing photo bands (RD-E-30, RD-E-31)

Three full-bleed bands, dark in both themes, decorative (`alt=""`), CSS gradient scrims only, no backdrop blur, never upscaled.

| Band | Master | Placement | Copy |
|---|---|---|---|
| Boundary | `photo-boundary-master.jpg` | Behind "What GainPeak won't do" (the existing `boundary` section; its words change only by brand) | The section's own label, title and body |
| Effort | `photo-effort-master.jpg` | A new band between "The call" and "Every set" | Proposed: title "The work is yours." Sub: "Log every set. GainPeak reads it, lift by lift." E7 checks it against the landing claim tests and may shorten it; it makes no new claim. |
| Closing | `photo-closing-master.jpg` | Behind the closing call to action ("Log the work. Get the call.") | The existing heading and buttons |

**Crops.** Wide (≥ 768 px): `band-<slot>-wide.webp` at the source's 1672 × 941, quality about 82. Tall (phone): an art-directed 2:3 crop around the right-weighted subject, about 627 × 941. Both are served through `<picture>` (or two `next/image` with breakpoint classes), lazy-loaded, with explicit sizes so nothing shifts.

**Scrims (built from tokens, both themes).**

- Wide: a left-to-right gradient from `#101114` at 92% to 0 at 70% of the width, plus a bottom-to-top gradient from `#101114` at 60% to 0 over the lower third. The text-safe area is the left 55%.
- Tall: a top-to-bottom gradient from `#101114` at 90% to 0 at 70% of the height. The text-safe area is the top 60%.
- Text is white and secondary text `#ffffffcc`; buttons are the normal `primary` and a secondary on `glassSolid`. White on the full-strength charcoal stop is 18.88:1. The photos are not measured here: E7 samples the text-safe area of each real crop and raises the stop alphas until every text line passes 4.5:1.

**Motion.** The existing `Reveal` (8 px, 200 ms) with its Reduce Motion fallback. No parallax.

## 10. New UI

### 10.1 Pagination control (PAG-01, RD-E-70)

```text
Phone (390):
┌──────────────────────────────────────────┐
│  ‹ Previous    1  [2]  3  …  7    Next ›  │
│               Page 2 of 7                  │
└──────────────────────────────────────────┘

Desktop:
┌──────────────────────────────────────────────────────────┐
│ Showing 11–20 of 64          ‹ Previous  1 [2] 3 … 7  Next › │
└──────────────────────────────────────────────────────────┘
```

- **Placement:** under the list, inside the screen's normal layout (not inside the list card). Hidden when there is one page.
- **Numbers:** at most five slots: first, last, current and its neighbours, with an ellipsis for gaps. Each is a 44 × 44 target. The current page is a `primary`-filled circle with `onAccent` text, `aria-current="page"`; others are quiet (`text`, hover `surfaceRaised`).
- **Previous / Next:** quiet buttons, 44 tall, chevron icons (`chevron-left` / `chevron-right`, added to the icon map in E5), disabled at the ends (`textSecondary`, not opacity).
- **Spoken:** "Page 2 of 7". On change, the list's heading takes focus and a polite live region says "Page 3 of 7".
- **Phone layout:** Previous and Next at the edges; the numbers between them; "Page 2 of 7" on a second line in `caption`. At the largest text sizes the numbers collapse to "2 of 7".
- **Desktop:** "Showing 11–20 of 64" on the left in `caption`.
- **iPhone:** the same control as a native row (Pressables with the same targets); paging replaces the items and scrolls to the list's top; selection haptic.
- **States:** loading keeps the control and shows the list skeleton; an error keeps the control with Retry in the list area.

### 10.2 History → Workouts filters (RD-E-71)

```text
History   [ Workouts | Calendar | Exercises ]
┌ Year ▾ 2026 ┐ ┌ Month ▾ All months ┐   Clear
┌──────────────────────────────────────────┐
│ Upper B · Northside Strength        Dec 7 │
│ 12 sets · 4 exercises                     │
│──────────────────────────────────────────│
│ … (10 per page)                           │
└──────────────────────────────────────────┘
  ‹ Previous  1 [2] 3 … 7  Next ›
```

- **Year:** "All years" plus each year with a workout, newest first. **Month:** "All months" plus the twelve months, disabled (not hidden) when the year has none. Native: menu pickers; web: `Select`.
- **Clear** appears only when a filter is on.
- **Empty under a filter:** "No workouts in November 2026." with "Clear filters". Empty with no filter keeps the shipped empty state.
- Filters and page live in the URL on the web (`?year=2026&month=11&page=2`) and in route params on iPhone, so returning from a workout restores both. Changing a filter resets to page 1.
- The Calendar segment is unchanged.

### 10.3 Exercise History → Rep Records and Sessions (RD-E-71)

Rep Records (10 per page, by reps ascending) and Sessions (10 per page, newest first) each get their own control under their card. The record tiles above (best set, e1RM, heaviest) and the trend chart are not paginated and are computed over all history. Changing one section's page leaves the other's.

### 10.4 Compact You sections (RD-E-72)

The Highlights · Blocks · Workouts tabs stay (`p3s-me-*`).

- **Blocks:** the three most recent blocks as rows (name, status: Active / Draft / Archived with dates, weeks), then a full-width quiet row **View all blocks ›** to the Plan library, which paginates by RD-E-70. With no blocks: the shipped empty state.
- **Workouts:** the four most recent finished workouts as rows (session, gym, date, sets), then **View workout history ›** to History → Workouts. The month grid goes.
- **Stats:** Workouts · Friends · **Goals**. "Goals" counts goals reached, as "Goals reached" did. It stays one line at default sizes; at the largest sizes the three stats wrap as a group, never a single word.
- The owner-only note stays. Friend profiles are unchanged (only the C showcase).

### 10.5 Tour return (HELP-01, RD-E-80)

- A tour started from Help (a tour card, or an article's "Show me") returns to that same Help screen on finish, skip or dismiss, with focus on the control that started it.
- A tour started elsewhere returns to where it started.
- Visuals are unchanged apart from Balanced tokens: the coach mark is a `surface` card with `elevation.float`, radius 16, the target outlined by a 2 px `ring` (no glow), Back / Next / Done as quiet and primary buttons. Reduce Motion removes the transitions.

### 10.6 Weight units

A4c's design ([../o2-a4c-weight-units/design.md](../o2-a4c-weight-units/design.md)) is the behaviour contract: Settings → Units (web tiles, iPhone checked list), the kg editor, "Logged as" on edit set, goals and reading surfaces. Its visuals take the Balanced tokens. The kg editor is the §6.4 editor with "kg" as the unit and the kg steps. The preview in this folder draws both.

## 11. Accessibility, privacy and data sensitivity

- Every pair in §4.5 passes; the contrast test gains the `brand` and GainPeak pairs.
- Focus: the A6 2 px `ring` outline everywhere; the workout number box uses a 1.5 px full-strength `ring` outline as its focus indicator.
- Reduce Motion, Reduce Transparency, Increase Contrast (`contrast-mode.ts` derives from the new tokens unchanged), Dynamic Type and zoom: as the Layered contract.
- The photo bands are decorative and add nothing to the reading order.
- Privacy is unchanged: compact You sections are owner-only reads, friend profiles still show only the C showcase, and the units preference never appears on a social surface.

## 12. Out of scope

- Restoring Round 3 preview layouts in place of accepted functionality.
- The Airy and Layered variations as themes.
- A custom wordmark, symbol changes, hero or Gyms photos, regenerated photos.
- External branding (domain, support email, Supabase Auth templates and sender, Stripe product and descriptor, App Store Connect name).
- Renaming identifiers (RD-E-60).
- Production anything.

## 13. User guidance, plan placement and client scope

- **What's New:** one entry announcing GainPeak and the new look (RD-E-50), one for kilograms (A4c RD-U16), and one for pagination and the compact You if E5 warrants it. Historical entries keep their text.
- **Tours and Help:** current help and tours say GainPeak (E4); HELP-01 return behaviour (E6); A4c's "Use kilograms or pounds" article (E8c).
- **Capability:** Free for everything here. Pro calls stay `progression_insights`.
- **Client scope:** both, plus the API for pagination and units. The landing is web only. Admin is web only.

**Copy changed by the rename (E4, RD-E-50).** Earlier design docs pin some shipped words verbatim, and their tests read them from those docs. The rename changes only the product's name in them; the earlier docs stay as they were (they're history), and this table records each change against the words that shipped, as B and C recorded their tour changes. The tests read it (`apps/web/tests/support/gainpeak-copy.ts`).

| Where | Before | After |
|---|---|---|
| Greeting, first visit (Pitch 10 design) | "Welcome to Overload, {N}." | "Welcome to GainPeak, {N}." |
| Greeting, first visit, no first name (Pitch 10 design) | "Welcome to Overload." | "Welcome to GainPeak." |
| Tour step `logging`, the Start button (Pitch 11 design) | "Start opens the workout one exercise at a time. On each card you enter the weight and reps you lifted, and Overload uses them to tell you when to progress, hold, or deload." | "Start opens the workout one exercise at a time. On each card you enter the weight and reps you lifted, and GainPeak uses them to tell you when to progress, hold, or deload." |
| Tour step `logging`, no Start button (Pitch 11 design) | "When a workout is planned, it appears here with a Start button. Each exercise gets its own card where you enter the weight and reps you lifted, and Overload uses them to tell you when to progress, hold, or deload." | "When a workout is planned, it appears here with a Start button. Each exercise gets its own card where you enter the weight and reps you lifted, and GainPeak uses them to tell you when to progress, hold, or deload." |
| Tour step `plan`, web (Pitch 11 design) | "Build your training here: a mesocycle of weeks, sessions on the days you train, and the sets and rep ranges for each exercise. Overload follows the plan you write." | "Build your training here: a mesocycle of weeks, sessions on the days you train, and the sets and rep ranges for each exercise. GainPeak follows the plan you write." |
| Tour step `plan`, iPhone (A4b) | "Build and edit your training here: a block of weeks, sessions on the days you train, and the sets and rep ranges for each exercise. Overload follows the plan you write. Plan Library keeps your drafts and earlier blocks, and activating one always asks first." | "Build and edit your training here: a block of weeks, sessions on the days you train, and the sets and rep ranges for each exercise. GainPeak follows the plan you write. Plan Library keeps your drafts and earlier blocks, and activating one always asks first." |
| Tour `whats-moved` title (A5 design §13) | "What moved in Overload 2.0" | "What moved in GainPeak 2.0" |
| Invitation title (A5 spec §7.5) | "Overload 2.0 is here" | "GainPeak 2.0 is here" |
| What's New `2026-12-10-clearer-free-and-pro` (A6 design §17), never in Production so not yet history; id kept | "Pro notes and locks now look and read the same on the web and iPhone. If Overload can't check your plan, it says so, and logging and your history work as usual. Keyboard focus is clearer on the web, VoiceOver announces more on iPhone, and both follow Reduce Motion and Increase Contrast." | "Pro notes and locks now look and read the same on the web and iPhone. If GainPeak can't check your plan, it says so, and logging and your history work as usual. Keyboard focus is clearer on the web, VoiceOver announces more on iPhone, and both follow Reduce Motion and Increase Contrast." |

## 14. Corrections to the spec found while extracting

All applied to `spec.md` in the E0 review (2026-12-16), together with the spec's Hero line and Selection rows (§3.4, §3.6, §7 rules 4 and 7).

| Where | Finding | Correction | Status |
|---|---|---|---|
| RD-E-11 | Light `accentText` `#2563eb` fails pairs the shipped contrast test already checks: on `accentSoft` over the canvas 4.35 and over `surfaceRaised` 4.43, and sits at 4.50 on `surfaceInset`. | Light `accentText` (and `recordText`) `#1d4ed8` (6.70 on white, 6.15 on `#f5f5f5`, 5.64 on the tint). `primary` stays `#2563eb`. | Applied to the spec (E0 review) |
| RD-E-12 | Light `progressText` `#15803d` passes on white (5.02) and on its fill over white (4.52) but fails on its fill over `surfaceRaised` (4.25), where the tag sits in the recommendation panel, and over the canvas (4.17). | Light `progressText` `#166534` (7.13 on white, 6.04 on the fill over raised). | Applied to the spec (E0 review) |
| RD-E-40 | "9,999.99" can't fit at 44–46 in the half-width field at 390 pt: it needs about 195 pt; the box is about 130. | 46 up to 4 characters, stepping down by length (≈ 40, 34, 30) so every value fits; steps pinned in E2. | Applied to the spec (E0 review) |
| §3 table, "Set-entry numerals" Layered column | "48 px at 500" is the iPhone value; the web ships 44 / 52 at 600. | Informational only. | Applied: the spec row now carries the RD-E-40 sizes |
| §3 table, "Selection" | For the focused number field, `accentEdge` is 2.30 / 1.85 against its surface, under the A6 3:1 focus rule. | The focused field uses the full-strength `ring`; `accentEdge` stays for the current-set card, whose "Set 2 · Now" text carries the meaning. | Applied to the spec (E0 review) |
| PROFILE-03 | The shipped label is "Goals reached" (`packages/shared/src/profile/copy.ts`), not "Goals achieved". | None: RD-E-72's "Goals" stands. | No change needed |

## 15. Component inventory

| Component | Web | iPhone | New or changed |
|---|---|---|---|
| `GainPeakLockup` / mark | `components/brand/gainpeak-lockup.tsx` | `assets/brand/gainpeak-mark.png` in `TodayHeader`, sign-in | New (replaces `OverloadLockup`) |
| Card, Panel, SectionLabel, Ring, Tag, Button | `components/layered/*`, `components/ui/button.tsx` | `src/ui/*` | Changed (tokens and shapes) |
| BlockCard | `this-week-strip.tsx` | `WeekSchedule.tsx` | Changed |
| WorkoutCard, Spotlight, GoalCard | `components/today/*` | `src/today/*` | Changed |
| ExerciseCard and the inline editor | `exercise-card.tsx`, `set-steppers.tsx` | `ExerciseCard.tsx`, `StepChip.tsx` | Changed (UX-02, UX-03) |
| `Pagination` | new, `components/layered/pagination.tsx` | new, `src/ui/Pagination.tsx` | New, shared pager model in `packages/shared` |
| History filters | History workouts list | History workouts screen | New |
| Compact Blocks and Workouts | `components/profile/blocks-list.tsx`, `you/workouts-section.tsx` | `src/profile/BlocksList.tsx`, `WorkoutGrid.tsx` | Changed |
| Units setting and kg editor | Settings, editor | Settings → Units, editor | New (A4c) |
| Photo band | `components/marketing/photo-band.tsx` | — | New, web only |
