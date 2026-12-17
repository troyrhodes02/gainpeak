---
version: 1.0.0
status: approved for staging implementation (owner brief 2026-12-16)
author: Claude Code (orchestrator)
last_updated: 2026-12-16
pitch_reference: pitch.md
design_reference: design.md
preview_reference: preview.tsx (new surfaces) and docs/design/round3/ (Balanced r3a source and six boards)
linear: milestone "GainPeak 2.0 — E Rebrand, Balanced Design, Corrections & Weight Units" (issue cap reached; PRs cite O2-E)
---

# GainPeak 2.0 (Overload 2.0 phase E) — Program Specification

## 1. Summary

The owner's brief ([pitch.md](pitch.md)) turns the accepted Overload 2.0 staging app into **GainPeak 2.0**:

1. the GainPeak identity: the Twin Peak symbol, the palette, and the live Geist wordmark;
2. Round 3 **Balanced** (`r3a`) as the visual language, superseding OD-1 (Layered);
3. the post-acceptance corrections (UX-02, UX-03, PAG-01, PROFILE-01 to 03, HELP-01);
4. three photo bands on the landing page;
5. the A4c lb/kg preference ([../o2-a4c-weight-units/spec.md](../o2-a4c-weight-units/spec.md)), with migration `9y` on `overload-dev` only;
6. real screenshots and the social image, captured last.

**Staging only.** Production, `main`, Production OTA, EAS Production and TestFlight are not authorized (OD-14 stands).

## 2. Inputs and their status (validated 2026-12-16)

| Input | Permanent location | Status |
|---|---|---|
| `gainpeak-symbol-master.svg` | `docs/rebrand/gainpeak/source/` | Valid SVG 1024×1024. One `<path>`, fill `#3B82F6`, no raster, text, script, style or external reference. Ink bounds 818×456 at (112, 282); the artboard is not trimmed. Legible at 16, 22, 32, 40, 1024 px on `#101114` and `#F5F5F5`. **No defect. Used unchanged.** |
| `photo-boundary-master.jpg`, `photo-effort-master.jpg`, `photo-closing-master.jpg` (renamed from the downloads; bytes unchanged) | `docs/rebrand/gainpeak/source/` | Baseline JPEG, **1672 × 941** each, 3 channels, untagged (treated as sRGB), no metadata. **They fail the ≥ 3840 × 2160 requirement.** Content matches the intended sections; the effort photo carries faint, illegible generated pseudo-lettering on the belt and a plate. See RD-E-30. |
| `photo-licences.md` | `docs/rebrand/gainpeak/source/` | Records AI generation (OpenAI image generation in ChatGPT), no releases or clearances. Measured properties and original filenames added. |
| Round 3 handoff (`README.md`, `concepts/r3.js`, `lib/*`, six `shots/r3a-*` boards, 780×1688) | `docs/design/round3/` | Complete. The owner's root copies are left untouched. |
| Asset audit | `docs/rebrand/gainpeak/gainpeak-asset-audit.md` | Evidence from `b90686fb`; paths rechecked by each slice. |

## 3. The Balanced rules (read from `docs/design/round3/concepts/r3.js`)

Balanced is the base stylesheet with `VARS.r3a` and **no** variant overrides (`VARIANT_CSS.r3a` is empty). The current app implements Layered (`r3c`). The handoff README says the variations "differ only in spacing, surfaces and type", so the move is mostly tokens and primitives, not layout.

| Property | Balanced `r3a` (adopted) | Layered `r3c` (current) |
|---|---|---|
| Card radius / inner radius | 24 / 16 | 20 / 12 |
| Card inner padding / gap between cards | 16 / 12 | 14 / 10 |
| Greeting | 24 px, weight 300, one line, tracking -0.025em; second clause in `textSecondary` | 22 px, 400 |
| Titles (session, exercise) | weight 500; session 30 px (line 34), exercise 23 px (line 28) | 550; 28 / 22 |
| Section headers | 17 px, weight 500, sentence case ("Goals", "Up next") | 12 px uppercase, tracked |
| Body / meta | 15 px 400 / 13.5 px `textSecondary` | — |
| Set-entry numerals | 46 at weight 500 up to 4 characters, then about 40 / 34 / 30 by length; E2 pins the steps (RD-E-40); tabular, centred (the source's 50 at 450) | 48 px at 500 |
| Set row | 44 px tall, radius 16; numerals 18 px 500 with 13.5 px unit | — |
| Card surface | flat `surface`, 1 px ring (`edge`), one soft shadow; no top-to-bottom card gradient | gradient `surfaceTop` → `surface`, inset panels with their own highlight |
| Inner panels (recommendation, steppers) | `surfaceRaised` with an inset 1 px `edge` | inset + highlight |
| Hero line | a thin centred `topLight` line at the top of exactly three things: Today's workout card, the workout's exercise card (`r3.js` 518, 617, 662, 728) and the current set (305). Nothing else, the Spotlight included | stronger, on more cards |
| Divider in the block card | solid 1 px `edge` | dashed |
| Selection (current set, focused field, active tab) | **Current set** only: a 1 px `accentEdge` ring plus a faint 4 px `selectionHalo` ring (brand at the source's 10% dark / 7% light). **Focused number field:** a 1.5 px full-strength `ring` outline (3:1, A6), no halo. **Active tab:** `accentSoft` fill with `accentText`, no ring. **No blurred glow** anywhere (OD-15, RD-E-21) | similar |
| Today in the block card | a solid primary pill, white text, no glow | same |
| Buttons | primary 52 px tall, radius 26, 17 px 600; quiet 44 px, 14 px 500, `textSecondary`; secondary 44 px with a 1 px `edgeStrong` ring | — |
| Ring (workout progress) | track `surfaceStrong`, value `brand`; value label 17 px 500 over 12 px 500 `textSecondary` | — |
| Tags | progress tag 26 px, radius 13, 13 px 600 on `progressFill`; deload tag 24 px with a faint amber ring | — |
| Tab bar | floating glass, 64 px, radius 32; selected tab `accentSoft` fill with `accentText` (Reduce Transparency: solid) | same mechanics |
| Numerals | `tabular-nums` everywhere numbers align | same |

Desktop boards are not in the handoff. Desktop layouts stay as accepted and take the Balanced tokens only.

## 4. Slices (each a PR into `staging`, with an independent review)

| # | PR | Contents | Client |
|---|---|---|---|
| E0 | Governance | This folder (pitch, design, spec, preview, runbook), masters and Balanced references committed, README OD-17/OD-18, skills and CLAUDE.md amendments (including A4c A1–A5) | Docs |
| E1 | Brand foundation | GainPeak + Balanced tokens, the derivation script and every derived asset, lockup, web icons and manifest, native icon/splash/name/permission strings, progress-card mark and wordmark, retired brand files | Both (needs a new dev build) |
| E2 | Balanced Today and Workout | Today and the active workout on both clients against the six boards, UX-02, UX-03 | Both |
| E3 | Balanced across the app | History, Plan (and builder), Goals, You, Friends, Settings, Help, exercise detail, summaries, billing/access, marketing components, desktop | Both |
| E4 | Copy rebrand | Every user-facing string, metadata, manifest, help, tours, What's New, invitation, export filename, reserved usernames, cards, permission copy (web side) | Both |
| E5 | Pagination and You | PAG-01, PROFILE-01 to 03 (server, API, web, native) | Both, plus API |
| E6 | Tours | HELP-01 | Both |
| E7 | Landing photography | Three photo bands | Web |
| E8a | Weight units S1+S2 | A4c shared core, `9y` on overload-dev (after an independent migration review), unit-aware writes, preference | Both, plus API and migration |
| E8b | Weight units S3 | A4c reads and API | API |
| E8c | Weight units S4–S6 | A4c web and iPhone UI, guidance | Both |
| E9 | Capture and closeout | Real screenshots and OG with `gainpeak_demo_*`, fixtures, full regression, owner guide update, closeout | Web, docs |

Order follows dependencies: tokens before screens; Balanced before pagination and units so their new UI is drawn once; captures last.

## 5. Acceptance (program level)

- The symbol on every surface comes from `gainpeak-symbol-master.svg` by script; no shape change.
- The four palette values appear as tokens (RD-E-10 to RD-E-13); every contrast pair in `packages/shared/src/design/contrast.ts` passes in both themes.
- Today and Workout match the `r3a` boards in layout rhythm, type, surfaces and selection, minus glows, with current features kept.
- No user-visible "Overload" remains outside history, legal-name notes and the support address (RD-E-50, a guard test).
- Every identifier in RD-E-60 is unchanged.
- Long lists page with numbered controls; changing page replaces items.
- Tours launched from Help return to Help.
- A4c acceptance criteria (its §17) pass on staging.
- Every check in the brief §20 either passes or is listed as unverified.

## Resolved Decisions

| # | Decision | Rationale and authority |
|---|---|---|
| RD-E-1 | The display name is **GainPeak** everywhere a user reads the product's name. "GainPeak 2.0" appears only where a version is meant: the What's New entry, the one-time invitation ("GainPeak 2.0 is here"), the "What moved in GainPeak 2.0" tour title, and the "What's new in GainPeak 2.0" help article (its title, summary and text) with the "Updated for GainPeak 2.0" badge on articles reviewed for 2.0, the "Where did Exercises and Gyms go?" article's "In GainPeak 2.0, …" and the Getting started topic's "where everything lives in 2.0" (widened in the E4 review). | Brief §2 (authority 1) |
| RD-E-2 | **OD-17** is recorded in the README and supersedes OD-1: *GainPeak uses Round 3 Balanced, Variation A, adapted to the current Overload 2.0 implementation and the GainPeak palette.* OD-1 stays as history. OD-2 (approved design details) still binds. **OD-15 (No glow) still binds**: the `r3a` source's `btn-glow`, `today-glow`, `lit` blur and ring drop-shadows are not adopted. | Brief §5.3 and §5.7 "avoid the previously disliked exaggerated blue glow" (1); OD-15 is a later owner decision than the Round 3 board |
| RD-E-3 | **OD-18** records the identity: name, Twin Peak symbol (`docs/rebrand/gainpeak/source/gainpeak-symbol-master.svg`), the palette, the live Geist wordmark, the charcoal app icon. | Brief §2 (1) |
| RD-E-4 | The handoff in `docs/design/round3/` is the visual contract for Today and Workout (it stands in for `preview.tsx` there). `preview.tsx` in this folder covers only the surfaces the boards don't show: pagination controls, History filters, the compact You sections, the Units setting and kg editor, and the landing photo bands. | CLAUDE.md UI-bearing order; brief §21 "don't create redundant proposals" (1, 2) |
| RD-E-5 | The owner's root files (the SVG, the renamed photos, `photo-licences.md`, `overload-round3-handoff/`) stay untracked and untouched; the committed copies in `docs/` are the permanent record. No master is committed twice. | Brief §4.5 (1) |
| RD-E-10 | **Brand blue `#3B82F6` is a new `brand` token.** It is used where no text sits on it: the symbol, progress rings, week segments, chart lines and points, focus rings (`ring`), the selection edge (`accentEdge` at 55% dark / 50% light), `accentSoft` (16% dark / 8% light), `selectionHalo` (the current set's 4 px ring, 10% dark / 7% light, from the source's `--lit`), `topLight` (the source's centre alphas, 55% dark / 30% light) and `canvasWash`. | Brief §2 palette (1); it fails 4.5:1 under white text (3.68) |
| RD-E-11 | **Text-bearing blue.** `primary` is `#2563EB` in both themes (filled buttons, the today pill; white text at 5.17:1). Light `accentText` and `recordText` are `#1D4ED8` (6.70:1 on white, 6.15:1 on `#F5F5F5`, 5.64:1 on the `accentSoft` tint); `#2563EB` failed the shipped tint pairs (4.35, 4.43; design.md §4.5, corrected in E0 review). Dark `accentText` is `#60A5FA` (7.43:1 on charcoal). These are shades of the approved blue for contrast, not a new palette; the owner reviews them in the acceptance pass (OQ-E-3). | Brief §2 "preserve accessibility contrast" (1); `contrast.ts` TEXT_PAIRS (2) |
| RD-E-12 | **Green `#22C55E`** is the positive/progression accent: dark `progressText` `#22C55E` on a `progressFill` of `#22C55E` at about 14% over the surface; light `progressText` `#166534` (7.13:1 on white, 6.04:1 on its fill over raised) on `#22C55E` at about 12%; `#15803D` failed on its fill over raised and canvas (4.25, 4.17; corrected in E0 review). Rising-trend chips use the same pair. Buttons, rings and charts stay blue. Deload amber, destructive red and record colours keep their meaning; record stays on the blue pair. | Brief §2 "use green intentionally" (1) |
| RD-E-13 | **Charcoal `#101114` is the dark canvas and the light text colour; off-white `#F5F5F5` is the light canvas and the dark text colour.** The Balanced surface ladder keeps its steps from the charcoal: dark `surface` ≈ `#181a1f`, `surfaceRaised` ≈ `#202228`, `surfaceInset` ≈ `#282b31`, `surfaceStrong` ≈ `#31343b`; light `surface` `#ffffff`, raised ≈ `#f7f7f8`, inset ≈ `#efeff1`, strong ≈ `#e4e4e7`. `surfaceTop` equals `surface` (no card gradient). Secondary text keeps Balanced's values (`#9aa3b2` dark, `#566074` light). Exact values may move a few units where a contrast pair needs it. | Brief §2 (1); `r3a` surface steps (1) |
| RD-E-14 | `splash.ts`: light `#F5F5F5`, dark `#101114`. `THEME_COLORS` and the web manifest use the canvases. The splash change alters the runtime fingerprint (a new dev build is needed anyway). | RD-E-21 |
| RD-E-20 | Every derived asset comes from `scripts/brand/derive-assets.mjs` (sharp), committed, rerunnable, reading only the masters in `docs/rebrand/gainpeak/source/`. Outputs and sizes follow the audit's §5 matrix. The symbol is placed by its **ink bounds** (818×456), never by the untrimmed artboard. | Brief §6 (1); reproducibility |
| RD-E-21 | **Icons.** iPhone icon: 1024×1024 opaque, `#101114`, symbol ink 62% of the canvas width, centred on its ink box and lifted 2% for optical balance; no corners, glow or text. Dark variant: the symbol on transparent; tinted variant: the symbol in greyscale on transparent; wired as `ios.icon: { light, dark, tinted }` (supported by the installed Expo SDK 58). Web: `favicon.ico` 16/32/48 and `icon.svg` with the symbol alone on transparent; `apple-icon.png` 180 opaque; manifest 192 and 512 opaque tiles; a 512 maskable with the symbol inside the central 80% circle. The 900 KB `app/icon.png` and every unused Overload brand PNG are deleted. | Brief §2 icon and §6 (1); audit §5 |
| RD-E-22 | **Native identity.** `name: "GainPeak"` (Production config) and `"GainPeak Dev"`. The four `CARD_MEDIA_STRINGS` say GainPeak. Icon `assets/brand/gainpeak-icon.png` (+ dark, tinted); splash `assets/brand/gainpeak-splash.png`; the in-app mark `assets/brand/gainpeak-mark.png` (separate, OTA-able). These change the fingerprint: **a new staging development build is required** before the owner sees them; OTAs published after E1 target the new runtime. Changing the Production config's display values builds nothing and publishes nothing. | Brief §6 (1) |
| RD-E-23 | The lockup component becomes `GainPeakLockup` (`components/brand/gainpeak-lockup.tsx`): `gainpeak-mark.svg` sized by height (the symbol is wide) and the live Geist word "GainPeak". The shared progress-card renderer draws the mark and "GainPeak"; its generated source is regenerated. | Brief §2 wordmark, §6 (1) |
| RD-E-24 | **The card palette follows the GainPeak tokens.** The shared progress-card renderer (`packages/shared/src/cards/render.ts`) cannot import at run time, so its colours stay literals, pinned equal to `colors` in `tokens.ts` by `apps/web/tests/unit/cards-palette.test.ts`. Dark: canvas `#101114` background, `surface` `#181A1F` panel, board and glow, `#F5F5F5` text, `textSecondary` muted, `accentText` `#60A5FA` eyebrow and accent, `surfaceInset` rule. Light: canvas `#F5F5F5`, `#101114` text, `accentText` `#1D4ED8` eyebrow and accent, `surfaceStrong` rule and edge. Photo and Video and `CARD_FIT_BACKDROP` (and the iPhone composer's backdrop): `#101114`. The Spotlight slab is `primary` `#2563EB` (white 5.17:1, the 90 % eyebrow 4.52:1); its stripes are `brand`. The R3 golden hashes were re-recorded after a side-by-side drawing log showed only colour values changed. | E1 review; RD-E-10 to RD-E-13; Pitch 28 RD-27 |
| RD-E-25 | **The brand marks are wide, not square, deliberately**: the symbol's ink box plus a small margin. iPhone `gainpeak-mark.png` 424 × 240; web `gainpeak-mark.svg` viewBox 834 × 472 and `gainpeak-mark.png` 905 × 512. Every lockup sizes the mark by height at the file's aspect; the aspect constants (`GAINPEAK_MARK_ASPECT`, `MARK_ASPECT`) are checked against the files' own dimensions by tests. The square app icons and favicons are separate files (RD-E-21). | E1 review; the symbol is 818 × 456 ink (RD-E-20) |
| RD-E-26 | **Blue text is `accentText`, never `primary`.** `primary` is a fill (3.37:1 as text on the dark card). Web text uses `text-accent-text`; `text-primary` is allowed only beside `fill-primary` on a filled icon (guard in `web-accessibility-guards.test.ts`). iPhone: no `color` takes `colors.primary` (one filled star excepted; `tests/primary-text-guard.test.ts`). The dark pressed fill deepens 5 % toward the canvas: 3.14:1 on the card, 2.87:1 on `surfaceRaised` while held, because primary at rest is only 3.08:1 there and design.md requires pressed to deepen. | E1 review; WCAG 1.4.3; design.md Primary button |
| RD-E-27 | **Desktop sidebar selection = tab bar selection.** The active sidebar and rail item (and Help & guides when current) is the `accentSoft` fill with `accentText` on its icon and label, no ring, as the phone tab bar's selected tab; the sidebar itself sits on `surface` with a `cardRing` edge. The `r3a` source's raised fill (`.sb-i.on`, `.ri.on`) is not adopted. | Preserves the accepted A5 desktop look (RD-A5-83); brief §5.6 "preserve desktop"; orchestrator decision in E3 review |
| RD-E-28 | **History calendar: today is the solid blue cell.** Today is the solid `primary` cell with `onAccent` text (no glow). A selected day is marked by a 1.5 px ring in the full-strength `ring` token (brand, 3:1 or more on the card, as the focused field), on both clients: a selected day that isn't today is `accentSoft` with that ring; when today is the selected day, the ring sits 2 px outside the solid `primary` cell so the selection stays visible. `accentEdge` (under 3:1) is not used for it (E3 review). Previously the selected day was the solid one. | Balanced "today is a solid blue pill" (design.md §3.8, §7 rule 4), as in the block card; orchestrator decision in E3 review |
| RD-E-30 | **Photos are never upscaled.** Derived WebPs are at most the source's 1672 × 941: wide crops at the source size (`band-<slot>-wide.webp`, 1672 × 941, quality ≈ 82), tall art-directed 2:3 crops around the right-weighted subject (`band-<slot>-tall.webp`, about 627 × 941). The brief's 2560 × 1440 and 1080 × 1620 targets **cannot be met without fabricating detail**. The bands are scrimmed dark, which hides softness. The owner can drop higher-resolution masters under the same names and rerun the script. This is reported as a limitation, not a blocker. | Brief §4.3 "do not regenerate", "genuine source resolution" (1) |
| RD-E-31 | Photo bands read dark in both themes (white text over a CSS gradient scrim built from the dark canvas), as before D. They are decorative (`alt=""`). There is no new backdrop blur. Text-safe areas: the left 55% on desktop, the top 60% on phones. Bands sit behind "What GainPeak won't do", a new band between "The call" and "Every set", and the closing call to action. There is no hero or Gyms photo. | Brief §8 (1); audit D7 |
| RD-E-40 | **UX-02.** Focused and unfocused weight and rep fields share one box size and one baseline. Numerals are vertically centred (native: no extra `lineHeight` padding; `includeFontPadding` is irrelevant on iOS, so it's centred by matching `lineHeight` to the box). Numerals are 46 at weight 500 up to 4 characters, then about 40 / 34 / 30 by length, so "9,999.99" fits the half-width box without clipping; E2 pins the steps (corrected in E0 review: one size of 44–46 cannot fit it). Weight and reps are symmetrical. Dynamic Type scales within a cap, with the box growing rather than clipping. | Brief §9 (1) |
| RD-E-41 | **UX-03.** The trailing "Next" on upcoming set rows is removed on both clients (the `r3a` board shows it; the owner's correction wins). Up next, next-exercise navigation, Log set and Finish are untouched. | Brief §10 (1) |
| RD-E-50 | **Copy.** Current help, tours, onboarding, marketing, metadata, errors and support copy say GainPeak. Historical What's New entries keep their original text (they're dated history); a new What's New entry announces the rename. The one-time 2.0 invitation becomes "GainPeak 2.0" for anyone who hasn't dismissed it. Legal pages name the service "GainPeak (formerly Overload)" at first mention; the privacy-policy effective date and any legal identity are **not** changed (an owner decision before Production, OQ-E-2). The support address `support@overloadtraining.app` and every domain stay. A guard test fails on a user-visible "Overload" outside an allow-list (history, legal "formerly", the support address, identifiers). | Brief §7 (1) |
| RD-E-51 | The export filename becomes `gainpeak-export-<date>.json` on both clients. Import and `isAccountExport` accept both old and new files; `formatVersion` stays 1. | Brief §7 export (1); A4c RD-U12 |
| RD-E-52 | Reserved username prefixes become `admin`, `overload`, `gainpeak`. Separator and case variants are already covered by `isReservedUsername`; `gain_peak`-style separator variants are covered by its normalisation. Demo handles become `gainpeak_demo_*`. | Brief §7, §19 (1) |
| RD-E-60 | **Unchanged identifiers:** bundle IDs `app.overloadtraining` / `.dev`; EAS slug `overload`, owner, project ID, channels; schemes `overload://` / `overload-dev://`; `X-Overload-App-Version` (and A4c's `X-Overload-Weight-Units`); storage keys `overload.*`; `@overload/*` packages; `OVERLOAD_*` / `EXPO_PUBLIC_OVERLOAD_ENV`; `overload-card-video` / `OverloadCardVideo`; `OverloadGeist`; Supabase and Vercel projects; schema, enums, migrations; Linear `OVE`; GitHub repository. A test pins the native ones. | Brief §7 (1) |
| RD-E-70 | **Pagination (PAG-01).** One shared pager model (`packages/shared`) and one control per client: `Previous · 1 2 3 … N · Next`, at most 5 numbers with ellipses, 44 px targets, an `aria-current`/accessibility state, and announcing "Page 2 of 7". Changing page replaces the items and scrolls to the list's top. Default page size **10** for workouts, sessions, rep records and blocks; **20** for friends, requests and shared items. Server queries take `page` and `pageSize` (at most 50), order deterministically (date desc, then id), and return `{ items, page, pageSize, total, totalPages }`. **Mobile API: additive.** Without the new params an endpoint answers in its legacy shape, so installed builds keep working. Web state lives in search params (`?page=2&month=2026-11`); native state lives in route params, so going to a detail and back restores it. Short previews, charts and the calendar are not paginated. | Brief §11 (1); CLAUDE.md mobile API backward compatibility (2) |
| RD-E-71 | History Workouts gets month and year filters (in the account's timezone), combined with pagination. The accepted History Calendar layout is unchanged. Exercise History paginates Rep Records and Sessions, with record calculations unchanged (computed over all history, never over a page). | Brief §11 (1) |
| RD-E-72 | **You (PROFILE-01 to 03).** Blocks: the 3 most recent, then **View all blocks** to the existing Plan Library (paginated by RD-E-70). Workouts: the 4 most recent finished, then **View workout history** to History. The stat label is **Goals**, its count still goals reached. Friend profiles change nothing: still only the C showcase. | Brief §12–§14 (1); CLAUDE.md first invariant (2) |
| RD-E-80 | **Tours (HELP-01).** A tour remembers where it was launched from. Launched from Help (a tour card or an article's "Show me"), it returns to the same Help screen on finish, skip or dismiss; elsewhere it returns to its origin. Route changes inside a tour are cut to those the steps need. Target lookup waits on layout events, not fixed timers. Reduce Motion removes transitions. An active workout is never started, finished or changed by a tour. Replay stays available. | Brief §15 (1) |
| RD-E-90 | **A4c** is implemented as its spec says (option A, RD-U1 to RD-U16). The owner's brief is the approval of its gates: the upstream amendments A1–A5 are applied in E0, and its UI preview is part of this folder's `preview.tsx`. Its Open Question 1 is answered by order: `9y` ships with GainPeak 2.0. Production applies `9x` → `9y` → `9z` in name order; overload-dev applies `9y` after `9z` (already applied); E8a's migration review confirms the out-of-order apply is safe. Open Questions 3 and 4 take their defaults. `9y` is applied to `overload-dev` only, after an independent migration review. | Brief §16 (1); A4c spec gates |
| RD-E-91 | Entitlement code and labels are unchanged. "Pro — Complimentary" stays the comp label; "Pro — included for everyone" stays only the free-Pro-period display for accounts with no Pro of their own. Free is verified on the non-staging preview (genuine Free) and on staging (included override). Nothing starts a checkout. | Brief §17 (1); OD-11 |

## Open Questions (for the owner; none blocks staging)

- **OQ-E-1 — Photo resolution.** The masters are 1672 × 941. Supply higher-resolution originals under the same names if the bands look soft on large displays.
- **OQ-E-2 — Legal identity.** The privacy policy and terms name the service "GainPeak (formerly Overload)" with their dates unchanged. Before Production, decide the legal name, the effective date and the support address.
- **OQ-E-3 — Contrast shades.** `#2563EB` (`primary`, the filled blue under white text), `#1D4ED8` (light-mode link and record text) and `#166534` (light-mode green text) are shades of the approved palette chosen for contrast. Confirm them in the acceptance pass.
- **OQ-E-4 — External branding** (deferred by the brief): domain, support email, Supabase Auth templates and sender name, Stripe product and descriptor, App Store Connect name.
