# GainPeak rebrand: asset and media audit (read-only)

Audited 2026-12-16 against `staging` at `b90686fb` (clean checkout). Nothing in the repository, Vercel, EAS or Supabase was changed.

---

## 1. Executive summary

**You need to create 4 source files, with 2 optional extras.** Everything else is derived from them or captured from the finished app.

| # | What you create | Why it can't be derived |
|---|---|---|
| 1 | **GainPeak symbol master** (vector SVG) | It's the new identity. Nothing in the repository describes it. |
| 2–4 | **Three landing photographs** (wide masters) | The old photos have no licence on record and are retired. Some also show third-party logos and an identifiable face. |
| opt. | **Custom wordmark** (vector SVG) | Only needed if you don't want "GainPeak" set in Geist, the app's current typeface (decision D3). |
| opt. | **Hero/backdrop and gym-detail photographs** | Only needed if you want photography in those two places as well (D8). |

Once you approve the symbol, I can make the remaining outputs from it, about **30 files**:
- every app-icon size;
- the iPhone splash;
- the favicons and web app icons;
- the in-app marks;
- the progress-card mark;
- the photo crops.

The **app icon composition** (the symbol on its background) also comes from the symbol. You only need to approve it, unless you'd rather design a richer icon yourself.

These must be **captured from the real, finished app**, never generated: the 18 landing screenshots, the social image (Open Graph), and any future App Store screenshots.

**What the repository does and doesn't know:**
- **GainPeak** appears nowhere in the repository. Its logo, colours, tagline, typeface and photography direction are not available to this audit.
- **"Round 3 Balanced"** is variation **A** of Signature Night Refined. It's on your claude.ai board "Overload 2.0 · Round 3 Signature Night Refinement", whose `r3a-*` shots are there. The repository records the opposite decision: **OD-1** says *Layered (Round 3 C)* is the direction and *"Balanced and Airy are not selectable themes"*. Only the `r3c-*` and `r3x-*` boards are in the repository. This needs a recorded decision before implementation (D1).
- **Brand assets:** Balanced uses the same Geist typeface and the same brand row, so switching to it doesn't by itself require any new brand assets.

---

## 2. What exists today

### 2.1 Brand files (all Overload-branded)

| File | Size | What it is | Used by |
|---|---|---|---|
| `apps/web/public/brand/overload-mark.png` | 737×737, transparent | Blue mark, trimmed (blue ≈ `#015AFC`) | `components/brand/overload-lockup.tsx` (every web lockup), `components/cards/progress-card-composer.tsx`, `scripts/marketing-shots/og-template.html` |
| `apps/web/public/brand/overload-icon.png` | 1254×1254, opaque, ~900 KB | Rounded black tile with the mark. The corners are drawn into the image and the outside is black. | `app/manifest.ts` |
| `apps/web/src/app/icon.png` | Byte-identical copy of the tile | The favicon (a 900 KB favicon) | Next.js file convention |
| `apps/web/src/app/apple-icon.png` | Byte-identical copy of the tile | The Apple touch icon | Next.js file convention |
| `apps/web/src/app/opengraph-image.png` + `.alt.txt` | 1200×630 | Composed by `scripts/marketing-shots/og.ts` from the lockup and a real Today capture | Every public page (`lib/marketing/site.ts` `SOCIAL_IMAGE`) |
| `apps/web/public/brand/overload-logo.png` | 1536×1024 | Black OVERLOAD wordmark lockup | **Unused** |
| `apps/web/public/brand/overload-symbol.png` | 1536×1024 | The mark on a wide canvas | **Unused** |
| `apps/web/public/brand/overload-wordmark-hero.png` | 1536×1024 | White OVERLOAD on a grey texture with a halo | **Unused** |
| `apps/web/public/brand/overload-icon-glow.png` | 1254×1254 | A glowing tile | **Unused** |
| `apps/mobile/assets/icon.png` | 1024×1024, opaque | iPhone app icon: the mark on near-black | `app.config.ts` (`icon`, Production and Dev) |
| `apps/mobile/assets/splash-icon.png` | 512×512, transparent | The mark | `app.config.ts` splash (light and dark, `imageWidth: 96`); **also** the in-app mark in `src/today/TodayHeader.tsx` (22 pt), `src/app/(auth)/index.tsx` (40 pt) and `src/cards/card-assets.ts` (progress cards) |
| `apps/mobile/modules/overload-card-video/test/overlay-panel-top-right.png` | 1080×1920 | Test fixture: a card panel reading "Overload" | Native card-video test |

### 2.2 How the brand appears in the product

- **Web lockup:** `OverloadLockup` = mark PNG + the word **"Overload" as live Geist text**. It's used in:
  - the sidebar and rail (`shell/app-nav.tsx`, `shell/app-shell.tsx`);
  - the Today header;
  - the auth card;
  - the admin shell;
  - the marketing header (`marketing/marketing-frame.tsx`);
  - `/design-system`.
- **iPhone:** the mark PNG plus "Overload" as live text on the sign-in screen and the Today brand row.
- **Progress cards** (shared renderer `packages/shared/src/cards/render.ts`): the mark plus the word "Overload" drawn in Geist. The renderer always draws it.
- **No illustrations anywhere.** Empty states, onboarding, tours, Help, goals and achievements use only Lucide (web) and SF Symbols (iPhone) icons, through `packages/shared/src/design/icons.ts`. **None of these need regenerating.**
- **Exercise images** are the public-domain free-exercise-db set in Supabase Storage. They're unbranded, so reuse them.
- **Email:** no email templates or email imagery are in the repository. Supabase Auth sends with its own templates, configured in each Supabase dashboard (`apps/web/supabase/config.toml` only has `sender_name = "Overload"` commented out).
- **Android:** the app is iPhone-only (`platforms: ["ios"]`). No adaptive, monochrome or notification icons are needed. There are no push notifications.

### 2.3 Fonts

| Font | Where | Licence | Change needed? |
|---|---|---|---|
| Geist | Web via `next/font/google` (`app/layout.tsx`), iPhone via `@expo-google-fonts/geist` (also embedded in progress cards as the internal family "OverloadGeist") | SIL Open Font License | **No.** Balanced (R3 A) uses Geist too. |
| Inter (`docs/pitches/_shared-assets/fonts/inter-latin-variable.woff2`) | Design previews in docs only | SIL Open Font License | No |

**Wordmark typeface:** if you choose a custom wordmark (D3), set it in any typeface and convert it to outlines in the SVG. No font file ships, but **check the typeface licence allows logo use**.

### 2.4 Colours (for reference, not a decision)

| Colour | Value |
|---|---|
| Accent token (`packages/shared/src/design/tokens.ts`) | `#1a66ff`, accent text `#6a9bff` |
| Mark blue | ≈ `#015AFC` |
| Splash backgrounds (`packages/shared/src/design/splash.ts`) | light `#eef1f6`, dark `#090a0d` |
| Manifest | `#0b0b0c` (slightly off the token) |

Your standing rule applies: **no different blue palette without your review.** If GainPeak keeps the current blue, no colour work is needed.

### 2.5 Landing page: then and now

**Before Overload 2.0 D** (commit `6e8492d0^`): six photos in `apps/web/public/images/landing/`.
- **Hero:** a photo behind the product panel.
- **Two full-bleed "immersive bands"** with a dark scrim. Effort: "The work". Floor: "Built for the long run".
- **A square detail photo** beside "log".
- **A machine-stack photo** beside "gyms".
- **The "What Overload won't do" band** over the gym-atmosphere photo, forced dark in both themes.
- **How it was built:** `components/landing/landing-image.tsx`, `immersive-band.tsx` and `lib/landing/images.ts` (deleted by D, recoverable from git). They drew the scrims in CSS: a vertical gradient from `background` through `background/80`, plus a left wash from `background/75` to transparent.

**Now:** D retired all photography (RD-D-10). Each section shows real captures, or nothing.
- **Sections in order:**
  1. hero (desktop + phone Today pair);
  2. today (spotlight);
  3. call (exercise);
  4. log (history + workout);
  5. gyms (no media);
  6. friends (profile);
  7. help;
  8. **boundary** band ("What Overload won't do", now a plain card);
  9. **plans** band;
  10. platforms;
  11. final call to action.
- **The six photos** are still on disk, unreferenced (OQ-D-1).

---

## 3. Deliverable A: asset checklist

### 3.1 Must be provided by you before implementation

| ID | File (delivered to you, then committed by me) | Format | Canvas | Priority |
|---|---|---|---|---|
| **BRAND-001** | `gainpeak-symbol-master.svg` | SVG (flat paths, no embedded raster, no text) | Square artboard, e.g. 1024×1024, symbol filling 100% (trimmed) | **Blocking** |
| **BRAND-002** *(only if D3 = custom wordmark)* | `gainpeak-wordmark-master.svg`, plus `gainpeak-lockup-horizontal-master.svg` | SVG, outlined | Tight bounds, height-normalised (cap height ≈ 0.45 × mark height) | Blocking if chosen |
| **PHOTO-001** | `photo-boundary-master.jpg` | JPEG q≥92 or 16-bit PNG/TIFF, sRGB | ≥ **3840×2160** (16:9), landscape | **Blocking** for the photo restoration |
| **PHOTO-002** | `photo-effort-master.jpg` | as above | ≥ 3840×2160 | **Blocking** for the photo restoration |
| **PHOTO-003** | `photo-closing-master.jpg` | as above | ≥ 3840×2160 | **Blocking** for the photo restoration |
| **LIC-001** | `photo-licences.md` | Text | n/a | **Blocking.** One entry per photo: source, licence or "own shoot"/"AI-generated (tool)", model/property release if a face or private gym is identifiable. |

### 3.2 I can make these from your approved masters (you approve them)

These need an approved BRAND-001 (and BRAND-002 if chosen). The full size matrix is in §5.

| ID | Output | From |
|---|---|---|
| ICON-001 | iPhone app icon 1024 (`apps/mobile/assets/brand/gainpeak-icon.png`) | BRAND-001 + background (D5). **You approve it on a device.** |
| ICON-002/003 | iPhone dark and tinted icon variants (optional) | BRAND-001 |
| SPLASH-001 | iPhone splash mark | BRAND-001 |
| MARK-001/002 | In-app mark (iPhone PNG; web SVG + PNG) | BRAND-001 |
| WEB-001…006 | favicon.ico, icon.svg, apple-icon.png, manifest 192/512/maskable | BRAND-001 + ICON-001 |
| CARD-001 | Progress-card mark | BRAND-001 (same file as MARK-002) |
| PHOTO-*-crops | Wide and tall WebP crops per photo | PHOTO-001…003 |

### 3.3 Captured from the finished app (never generated)

| ID | Output | How |
|---|---|---|
| SHOT-001 | 18 landing screenshots, `apps/web/public/marketing/screens/o2/*.webp` (phone 780×1688, desktop 2880×1800, WebP q90, light + dark) | `apps/web/scripts/marketing-shots/cli.ts` against **staging**, with fresh demo accounts, **after** the rebrand and Balanced changes have landed |
| OG-001 | `apps/web/src/app/opengraph-image.png` (1200×630, under 300 KB) + `opengraph-image.alt.txt` | `apps/web/scripts/marketing-shots/og.ts`: new lockup + the new dark desktop Today capture |
| FIX-001 | The card-video test fixture (`overlay-panel-top-right.png`, 1080×1920) | Regenerated by the card renderer after the wordmark changes |

### 3.4 Reuse as they are

These are covered in §7: Geist, Inter, Lucide icons, SF Symbols, exercise images, the design tokens (if the colour stays), and the reference boards in docs (historical).

### 3.5 Optional or future

| ID | What | When |
|---|---|---|
| PHOTO-004 | Hero backdrop photo (behind the real captures, heavily scrimmed) | Only if D8 says yes. Default: no. The real product stays the hero, as D intended. |
| PHOTO-005 | Machine-stack detail beside "gyms" (portrait 3:4, ≥ 2400×3200) | Optional. It must not show invented working weights (RD-D-16). |
| BRAND-003 | Dev-build icon variant (e.g. the icon with a small "DEV" corner band) | Optional, so the dev and real apps are distinguishable on your home screen |
| BRAND-004 | iOS 26 Icon Composer `.icon` package (layered glass icon) | Future. The installed Expo (SDK 58) accepts a `.icon` directory for `ios.icon`. The flat 1024 PNG works in the meantime. |
| STORE-001 | App Store screenshots (6.9", 1320×2868) | Only at App Store submission. Captured from the real iPhone app. TestFlight doesn't need them. |
| SOCIAL-001 | Launch and announcement graphics | Marketing, after release |

---

## 4. Deliverable B: briefs you can take into an image-generation chat

How to use these:
- Paste one brief per conversation.
- Image models are poor at exact geometry and spelling. Use them to **explore** the symbol, then have the chosen concept **redrawn as a clean vector** (Figma or Illustrator, or send me the approved concept and I'll redraw it as SVG geometry for your approval).
- **Never accept generated lettering** for "GainPeak". The wordmark comes from real font outlines.
- Anything in **[brackets]** is your decision. It isn't documented anywhere I could see.

### BRIEF BRAND-001: GainPeak symbol

```
Design a single-colour brand symbol (no text) for "GainPeak", a strength-training
tracker that tells lifters whether to progress, hold or deload each lift.

Constraints:
- Flat geometric vector symbol, one solid colour, no gradients, no glow, no shadows,
  no 3D, no outlines-only thin strokes. Must read at 16 px (browser tab) and 22 px
  (app header) as well as 1024 px.
- Square-friendly silhouette: fills a square without large empty corners, roughly
  as wide as it is tall.
- No letters unless [owner decides a G/P monogram is wanted].
- Concept direction: [owner decision — e.g. a peak / upward step / summit; the
  current Overload mark is an angular, chamfered geometric glyph in electric blue].
- Colour: [owner decision; current product blue is #1A66FF (UI) / #015AFC (mark) —
  keep unless a new palette is approved].
- Must sit on both a very dark canvas (#090A0D) and a light canvas (#EEF1F6)
  without changing colour.
- Avoid resemblance to existing fitness brands' marks (mountain logos are common:
  make it distinctive).

Deliver: the symbol centred on a plain white square and the same on #090A0D,
plus a 16×16 and 32×32 preview to judge legibility.
```

**Final file:** `gainpeak-symbol-master.svg`, square, trimmed, one fill colour, plain paths, no `<text>` and no embedded images.

**Before accepting it, check:**
- At 16 px it's a recognisable shape, not a blob.
- It contrasts at least 3:1 against both `#090a0d` and `#eef1f6` (WCAG non-text contrast).
- It has no hairlines under 1/24 of its height.
- It doesn't resemble a known fitness logo (do a quick reverse-image search).
- It works in a single colour. That's required for the tinted iOS icon and for favicons.

### BRIEF BRAND-002: GainPeak wordmark (only if D3 = custom)

```
Create a wordmark reading exactly "GainPeak" — capital G, capital P, all other
letters lowercase, one word, no space. Never all caps.
Typeface direction: [owner decision; the app UI uses Geist, a neutral geometric
sans — a wordmark in Geist SemiBold matches the product]. Tight but not cramped
tracking. Single colour. Pair it to the left-aligned GainPeak symbol with a gap of
~0.35× the symbol height, symbol height ≈ 1.6× the cap height.
```

**Build it** by setting the text in the chosen font and converting to outlines. **Don't** use generated lettering.

**Final files:** `gainpeak-wordmark-master.svg` and `gainpeak-lockup-horizontal-master.svg`.

**Before accepting them, check:**
- The spelling and capitalisation are exactly "GainPeak".
- The typeface licence allows logo use.
- It reads at a 22 px symbol height.

### BRIEF ICON-001: app icon composition (approve, or design it yourself)

```
iPhone app icon for GainPeak, 1024×1024, square with NO rounded corners (iOS
applies the mask), fully opaque, no transparency, no text.
Background: [owner decision — default: the dark canvas #090A0D with a very subtle
top-to-bottom lift to #15181F, matching the current icon's look]. Centre the
GainPeak symbol at ~58% of the canvas width, optically centred. No glow, no
outer border, no drop shadow beyond a barely perceptible one. Must be legible at
40×40.
```

**Before accepting it, check:**
- It's 1024×1024 with no alpha channel, in sRGB (or Display P3).
- It has no drawn rounded corners. The current `overload-icon.png` has its corners drawn in and must not be copied.
- It's legible at 40 px (Settings) and 60 pt (Home Screen).
- It looks right on the iOS Home Screen on a real device in light and dark mode, against both busy and plain wallpapers.

### BRIEF PHOTO-001: "What GainPeak won't do" band (boundary)

```
Photorealistic, editorial, low-key photograph of a wide, quiet strength-training
floor: racks, platforms, dumbbell rows receding into depth. Very dark, moody,
cool-neutral grade, low saturation, deep blacks, a few practical light sources.
Landscape 16:9, at least 3840×2160. Subject and visual weight in the RIGHT third;
the LEFT 55% must be calm, dark and uncluttered (white text sits there). No people,
or one distant unrecognisable figure. Absolutely no logos, brand names, readable
text, numbers, signage or watermarks; plates and equipment unbranded.
Realistic equipment: plates fully seated, collars on, straight bars, correct rack
geometry.
```

### BRIEF PHOTO-002: effort band (between "The call" and "Every set")

```
Photorealistic, editorial, low-key photograph of a single lifter mid-effort under a
loaded barbell (squat or deadlift lockout), shot from a low three-quarter angle.
Face turned away, in shadow or out of frame — not identifiable. Dark, textured,
chalk dust catching a single hard side light, cool-neutral grade.
Landscape 16:9, at least 3840×2160. Lifter in the RIGHT third; LEFT 55% dark and calm
for white text. A clean PORTRAIT crop (2:3) must also be possible around the lifter.
No logos, brand names, readable text, numbers or watermarks on clothing, plates or
walls. Anatomically correct hands and grip, straight bar, plates seated, collars on.
```

### BRIEF PHOTO-003: closing call-to-action band ("Built for the long run")

```
Photorealistic, quiet photograph of a training-floor detail at the end of a
session: chalked hands resting on a barbell in a rack, or a bar racked with plates,
shallow depth of field. Dark, warm-to-neutral grade, calm mood — the end of the
work, not the struggle. Landscape 16:9, at least 3840×2160, subject in the right
third or lower right, the left and centre calm for a heading and two buttons.
No faces, logos, brand names, readable text, numbers or watermarks. Realistic
hands (five fingers, natural chalk), straight bar.
```

**Before accepting any photo, check:**
- It's a single master at the minimum size, sRGB, not upscaled.
- No logo, text, number, barcode or watermark is visible anywhere. Zoom to 100% on the plates, clothing, shoes and walls.
- Nobody is identifiable without a release.
- The equipment is physically plausible (bars, plates, collars, hands).
- White 32 px text over the left 55% reaches at least 4.5:1 contrast once the dark scrim is on. I'll measure this on the built page.
- Its licence or "AI-generated" origin is recorded in LIC-001.

Embedded metadata (EXIF, XMP, C2PA) is fine in the master. I strip it from every derived file: `tests/unit/image-metadata.test.ts` requires that.

*(PHOTO-004 and PHOTO-005, if chosen: same rules. Hero backdrop 16:9 ≥ 3840×2160 with the right half calm, because the captures sit there. Gym detail 3:4 portrait ≥ 2400×3200 of a weight stack or plate-loaded carriage with no readable load numbers.)*

---

## 5. Output and derivation matrix

One master per row group. **D** = I derive it, **C** = captured from the app, **O** = you provide it.

| Output (proposed path) | Size | Format, alpha | From | Notes |
|---|---|---|---|---|
| `apps/mobile/assets/brand/gainpeak-icon.png` | 1024×1024 | PNG, **no alpha**, square corners | D, ICON-001 | Expo/Xcode generate every iOS size from it: 180, 120, 87, 80, 60, 58, 40 px and the 1024 store icon |
| `apps/mobile/assets/brand/gainpeak-icon-dark.png` *(opt.)* | 1024×1024 | PNG, transparent background allowed | D | `ios.icon.dark`. Symbol only; the system draws the dark backdrop. |
| `apps/mobile/assets/brand/gainpeak-icon-tinted.png` *(opt.)* | 1024×1024 | PNG, greyscale | D | `ios.icon.tinted` |
| `apps/mobile/assets/brand/gainpeak-splash.png` | 1024×1024 | PNG, **transparent** | D | Symbol trimmed, ≤ 4% padding. Drawn at `imageWidth: 96` pt on `#eef1f6` / `#090a0d`. One file covers both themes if the symbol is a single mid-tone colour; otherwise also `gainpeak-splash-dark.png`. |
| `apps/mobile/assets/brand/gainpeak-mark.png` | 240×240 | PNG, transparent | D | In-app mark (22 pt Today, 40 pt sign-in, progress cards). **Keep it separate from the splash file** so the in-app mark can change by OTA (see §8.1). |
| `apps/web/public/brand/gainpeak-mark.svg` | vector | SVG | D | The web lockup (`next/image` accepts SVG) |
| `apps/web/public/brand/gainpeak-mark.png` | 512×512 | PNG, transparent, trimmed | D | Canvas uses: progress-card composer `MARK_SRC`, OG template |
| `apps/web/src/app/favicon.ico` | 16, 32, 48 | ICO (multi-size) | D | Symbol on transparent. Hand-tune 16 px if needed. |
| `apps/web/src/app/icon.svg` | vector | SVG | D | Modern tab icon. Replaces the 900 KB `icon.png` (delete that file). |
| `apps/web/src/app/apple-icon.png` | 180×180 | PNG, **no alpha**, square corners | D, ICON-001 | Apple touch icon |
| `apps/web/public/brand/gainpeak-app-192.png` | 192×192 | PNG, opaque | D, ICON-001 | Manifest `any` |
| `apps/web/public/brand/gainpeak-app-512.png` | 512×512 | PNG, opaque | D, ICON-001 | Manifest `any` |
| `apps/web/public/brand/gainpeak-app-maskable-512.png` | 512×512 | PNG, opaque | D | Manifest `maskable`: symbol inside the central safe circle (diameter 80% = 410 px) |
| `apps/web/src/app/opengraph-image.png` | 1200×630 | PNG, under 300 KB, no metadata | C, `og.ts` | Plus `opengraph-image.alt.txt` (a test keeps it equal to the site constant) |
| `apps/web/public/marketing/screens/o2/*.webp` (18) | 780×1688 / 2880×1800 | WebP q90 | C, `cli.ts` | After implementation, from staging |
| `apps/web/public/images/landing/band-<slot>-wide.webp` | 2560×1440 (plus a 1600×900 via `next/image` sizing) | WebP q≈80, no alpha, no metadata | D, PHOTO-00x | Desktop and tablet (≥ 768 px) |
| `apps/web/public/images/landing/band-<slot>-tall.webp` | 1080×1620 (2:3) | WebP q≈80 | D, PHOTO-00x crop you approve | Phone. Art-directed crop around the subject, not a centre crop. |

The photo files use brand-neutral names (`band-boundary`, `band-effort`, `band-closing`) so they survive any future rename.

---

## 6. Landing photography plan

**Where photos go** (selective, as you asked; the real captures stay the product proof):

| Section | Photo | Treatment |
|---|---|---|
| 8. Boundary ("What GainPeak won't do") | PHOTO-001 | Full-bleed band, as before D. It's the strongest original use. |
| New band between 3. "The call" and 4. "Every set" | PHOTO-002 | Full-bleed immersive band with one short line (the old "The work" band). Breaks up the run of screenshot sections. |
| 11. Final call to action | PHOTO-003 | Full-bleed band behind the heading and buttons |
| 1. Hero | *(PHOTO-004, optional)* | Default: **no**. D's design kept the hero for the real Today captures. If you want one, keep it a heavily scrimmed backdrop. |
| 5. Gyms | *(PHOTO-005, optional)* | A weight stack beside the text, with no invented numbers (RD-D-16) |
| 2, 6, 7, 9, 10 | none | They keep their real captures or plain text |

**How it's built** (for the implementation; nothing done now):
- **Overlays in CSS, never baked into the photo.** The old scrims are recoverable from `6e8492d0^:apps/web/src/components/landing/immersive-band.tsx`, as described in §2.5, built from tokens. That keeps the contrast tunable and works in both themes.
- **No new backdrop blur.** The A6 Reduce Transparency rule (RD-D-90) bans `backdrop-blur` outside the glass utility, so the scrims are gradients only.
- **Bands read dark in both themes** (white text on a dark scrim), as before D. That's decision D7. The alternative is a light scrim in light mode, which flattens the photos.
- **Desktop and phone get different crops** (wide 16:9 and tall 2:3) through `<picture>` or two `next/image` with breakpoint classes. One master per photo is enough if it was composed with the right-third subject. **The text-safe area is the left 55%** on desktop and the top 60% on phone.
- **Reveal motion** uses the existing `Reveal` (8 px, 200 ms, respects Reduce Motion).
- **Claim tests:** the landing copy tests ban the word "photo(s)" in visible text. Alt text for decorative bands should be `""`.

**Can the six existing photos be reused?** Only with proof of licence, and most shouldn't be anyway.

**On licensing:** the repository has **no licence or source record** for any of them. The old README only says "pick or license a photo". The "no copyright, use freely" string inside each file is the **colour profile's** notice, not a licence for the photo.

| File | Content | Verdict |
|---|---|---|
| `gym-atmosphere.webp` (6000×4000) | Dark training floor, strip lights | Good fit for PHOTO-001, **if you can show its licence** |
| `effort-band.webp` (5472×3648) | Lifter at a barbell, very dark, face hidden | Good fit for PHOTO-002, **if licensed** |
| `machine-detail.webp` (4000×6000) | Weight-stack close-up, numbers visible | Fits PHOTO-005, if licensed. The numbers are the stack's own labels, not a claim. |
| `hero-training.webp` (3360×5040) | Black-and-white pull-up | Reuse not recommended. It doesn't match the alt text and is portrait only. |
| `floor-band.webp` (5652×3746) | Bright floor, **readable equipment branding** on a treadmill | Retire |
| `training-detail.webp` (6960×4640) | Bench press, **identifiable face, brand text on plates, barcode sticker** | Retire |

---

## 7. Existing assets safe to reuse

- **Geist** (web and iPhone) and **Inter** (doc previews): open-font licence, and Balanced uses Geist.
- **Lucide icons** (web) and **SF Symbols** (iPhone) via the shared icon map. Unbranded, so **don't regenerate**.
- **Exercise images** (free-exercise-db, public domain, Supabase Storage `exercise-images`).
- **Design tokens and splash colours**, if the GainPeak colour stays the current blue (D4).
- **Approved reference boards** in `docs/pitches/overload-2-0/o2-00-design-governance/assets/reference/`: historical design contracts. Keep them as they are. If D1 adopts Balanced, **add** the `r3a-*` boards from your Round 3 artifact rather than replacing anything.
- **The capture tooling:** `scripts/marketing-shots/cli.ts`, `og.ts` and `strip-c2pa.ts` are reused to produce the new screenshots and social image.

## 8. Brand assets to retire (once replacements land; nothing deleted now)

| File | Why |
|---|---|
| `apps/web/public/brand/overload-logo.png`, `overload-symbol.png`, `overload-wordmark-hero.png`, `overload-icon-glow.png` | Unused, and Overload-branded. Only `strip-c2pa.ts` and two tests name them. |
| `apps/web/public/brand/overload-icon.png`, `overload-mark.png` | Replaced by the GainPeak icon and mark |
| `apps/web/src/app/icon.png`, `apple-icon.png` | Replaced by `favicon.ico`, `icon.svg` and the 180 px `apple-icon.png` |
| `apps/web/src/app/opengraph-image.png` | Recomposed |
| `apps/web/public/marketing/screens/o2/*.webp` (18) | Recaptured. They show the Overload lockup and `overload_demo_*` handles. |
| `apps/mobile/assets/icon.png`, `splash-icon.png` | Replaced by the files in `assets/brand/` |
| `apps/web/public/images/landing/*.webp` (6) and `README.md` | Retired by D. Delete them, or keep only the ones you can show a licence for and choose for the new bands (closes OQ-D-1). |
| `apps/mobile/modules/overload-card-video/test/overlay-panel-top-right.png` | Regenerated test fixture |

### 8.1 Important technical constraint

The **app icon, splash image, display name and photo/camera permission texts are compiled into the iPhone binary.** Changing them needs a **new native build**: a new staging development build is fine; Production/TestFlight is not authorised.
- **New-build-only:** the app icon, splash image, display name and permission texts.
- **Can arrive by staging OTA:** everything drawn by JavaScript (in-app mark, wordmark text, copy, progress cards).

Today the in-app mark **reuses** `splash-icon.png`. That's why §5 gives it its own file, so the two don't have to change together.

---

## 9. Deliverable C: rebrand integration map (nothing changed)

### 9.1 Asset references

- **Web lockup:** `apps/web/src/components/brand/overload-lockup.tsx` (mark src, alt text, the word, the component name). Its callers:
  - `shell/app-nav.tsx`, `shell/app-shell.tsx`;
  - `today/today-header.tsx`;
  - `auth/auth-card.tsx`;
  - `admin/admin-shell.tsx`;
  - `marketing/marketing-frame.tsx`;
  - `app/design-system/page.tsx`.
- **Web manifest and icons:** `app/manifest.ts` (icons, plus `name`, `short_name`, `#0b0b0c` colours); the `app/icon.png`, `apple-icon.png` and `opengraph-image.png` (+ `.alt.txt`) files.
- **Web progress cards:** `components/cards/progress-card-composer.tsx` (`MARK_SRC`).
- **Capture scripts:** `scripts/marketing-shots/og.ts`, `og-template.html`, `cli.ts` (demo handles), `strip-c2pa.ts` (file list).
- **Screenshot provenance:** `lib/marketing/screenshots.ts`; `docs/marketing/screenshot-provenance.md`.
- **Tests that name these files:** `tests/unit/og-image.test.ts`, `image-metadata.test.ts`, `marketing-screenshots.test.ts`, `marketing-pages.test.tsx`.
- **iPhone config:** `apps/mobile/app.config.ts` (`icon` and the `expo-splash-screen` image in both the Production and Dev configs). This changes the runtime fingerprint, so `apps/mobile/tests/fingerprint-inputs.test.ts` needs updating.
- **iPhone in-app mark:** `apps/mobile/src/today/TodayHeader.tsx`, `src/app/(auth)/index.tsx`, `src/cards/card-assets.ts`.
- **Shared card renderer:** `packages/shared/src/cards/render.ts` (draws "Overload"), plus the regenerated `render-source.generated.ts`.
- **Landing photos:** a new image-slot module and band component (pattern recoverable from `6e8492d0^`); `public/images/landing/README.md`.

### 9.2 Visible product name and copy

There are about **320 non-comment lines** saying "Overload": ~178 in `apps/web/src`, ~89 in `packages/shared/src`, ~54 in `apps/mobile/src`. Tests assert many of them.

| Area | Files |
|---|---|
| Legal | `app/(marketing)/privacy/page.tsx` (29 lines; also bump `PRIVACY_POLICY_UPDATED_ON`), terms |
| Help | `packages/shared/src/help/articles/*` (getting-started 15, progress 11, account 10, privacy 5, plans, goals, logging), `help/contextual.ts`, `help/topics.ts`, `help/copy.ts`, `help/invitation.ts`, `help/values.ts`, `help/reading.ts` |
| Tour, notes, invitation | `tour/content.ts`, `tour/tours.ts`, `release-notes/entries.ts` (D10: rewrite past notes or not), `apps/web/src/lib/tour/invitation.ts` ("Overload 2.0 is here") |
| Marketing | `lib/marketing/copy.ts`, `cta.ts`, `site.ts` (descriptions and alt text), `app/(marketing)/welcome`, `pricing`, `changelog`, `help/*` page metadata |
| Auth and account pages | `login`, `signup`, `forgot-password`, `reset-password`, `verify-email`, `suspended` (+ delete-account), `components/auth/support-card.tsx` |
| App screens | `(app)/page.tsx`, `you/page.tsx`, `settings/whats-new`, `components/billing/plan-billing.tsx`, `trial-notice-dialog.tsx`, `sharing/share-workout-button.tsx`, `send-feedback-form.tsx`, `lib/personalization/greeting.ts`, `lib/views/me.ts`, `admin/access-section.tsx`, `admin/layout.tsx`, `admin/billing/page.tsx` |
| Shared copy | `cards/copy.ts` (+ `content.ts`), `sharing/copy.ts`, `billing/copy.ts`, `settings/rows.ts`, `entitlements/copy.ts` |
| iPhone | `gates/Gates.tsx`, `today/TodayView.tsx`, `api/load-error.ts`, `api/errors.ts`, `workout/messages.ts`, `workout/WorkoutScreen.tsx`, `ui/StateView.tsx`, `sharing/ShareWorkoutScreen.tsx`, `app/share-send.tsx`, `account/WhatsNewScreen.tsx`, `diagnostics/*` |
| API messages | `apps/web/src/lib/api/mobile/version.ts` (upgrade message), `rate-limit.ts` |
| Rename "Overload 2.0" in text? | It appears in the What's New entry, the invitation and Help. That's decision D10. |

### 9.3 Web metadata and social preview

- `apps/web/src/app/layout.tsx`: `title`, `applicationName`, `openGraph.title`/`siteName`.
- `app/manifest.ts`: `name`, `short_name`.
- `welcome/page.tsx`: `title: "Overload — know whether to progress, hold, or deload"`.
- Each public page's metadata.
- `opengraph-image.alt.txt`.
- The `SITE_DESCRIPTION` and social image alt text in `lib/marketing/site.ts`.

### 9.4 Expo and iPhone display name (needs a new native build)

- `apps/mobile/app.config.ts`:
  - `name: "Overload"` (Production) and `"Overload Dev"` (Dev). This is the Home Screen name.
  - `CARD_MEDIA_STRINGS`: four permission texts that say "Overload".
- **Outside the repository (your steps, later):** the App Store Connect app name, subtitle and TestFlight test notes.
- **Android:** none (not built).

### 9.5 Identifiers that should **not** change automatically

Renaming what users see doesn't require renaming any of these. Each change would break something: existing installs, OTA delivery, deep links, sign-ins or data.

| Identifier | Where | What breaks if renamed |
|---|---|---|
| Bundle IDs `app.overloadtraining` / `app.overloadtraining.dev` | `app.config.ts` | A new App Store app; TestFlight testers and installs orphaned |
| EAS `slug: "overload"`, `owner`, project ID, channels | `app.config.ts`, `eas.json` | OTA updates stop reaching installed apps |
| URL schemes `overload://`, `overload-dev://` | `app.config.ts` | Deep links and the dev-client launch URL |
| API header `X-Overload-App-Version` | `apps/mobile/src/api/client.ts`, `config/env.ts`, `apps/web/src/lib/api/mobile/version.ts` | Installed 1.0.0 builds send it. Keep it forever (backward compatibility). |
| Storage keys `overload.auth`, `overload.appearance`, `overload.staging-access`, `overload.checkout.pending`, `overload.history-calendar.focus` | iPhone secure store, browser local storage | Renaming signs everyone out or loses preferences |
| npm packages `@overload/web`, `@overload/shared`, `@overload/mobile` | ~1,440 imports | Pure churn, nothing visible |
| `EXPO_PUBLIC_OVERLOAD_ENV`, `OVERLOAD_*` env vars | Vercel, EAS | Deployment configuration |
| Native module `overload-card-video` / `OverloadCardVideo`, font family `OverloadGeist` | iPhone native code | Native build; nothing visible |
| Vercel project `overload-training`, Supabase `overload-dev`, the Production project, database names, Prisma enums | Infrastructure | Never automatically |
| Reserved username prefix `"overload"` | `apps/web/src/lib/accounts/signup-guards.ts` | **Keep it, and add** `"gainpeak"` (a code change for the implementation) |
| Export filename `overload-export…json` | `packages/shared/src/accounts/export-file.ts`, web export route | **Visible to users.** Decide whether to rename it (D13). It's safe either way. |
| Linear `OVE`, GitHub repository name | Tooling | Nothing visible |

### 9.6 Needs a separate later decision (not part of the asset work)

- **Domain:**
  - `PUBLIC_SITE_ORIGIN = "https://www.overloadtraining.app"` is hard-coded in `packages/shared/src/site/origin.ts`;
  - `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_APP_URL`;
  - the robots and sitemap files;
  - the absolute OG URL;
  - the Supabase Site URL and redirect allow-lists;
  - the Turnstile widget domains;
  - the podspec homepage.

  **No GainPeak domain is assumed.**
- **Support email** `support@overloadtraining.app` (`lib/accounts/support-email.ts`) and the SMTP from-address.
- **Supabase Auth email templates and sender name**, in both Supabase dashboards. Not in the repository.
- **Stripe:** product names, statement descriptor, Checkout and Customer Portal branding. **These are off-limits under your current rules.**
- **App Store Connect:** name, subtitle, privacy policy URL, privacy answers. Also check whether the name "GainPeak" is available on the App Store and as a trademark.
- **Legal documents:** the service and owner name in the privacy policy and terms.
- **Production:** web promotion, migrations, OTA and TestFlight all stay unauthorised.

---

## 10. Decisions you still need to make

| # | Decision | Blocks |
|---|---|---|
| **D1** | **Balanced (R3 A) vs the recorded OD-1 (Layered, R3 C).** Amend OD-1 and the design-system skill, and add the `r3a-*` boards to the repository references. | Implementation (not the assets) |
| **D2** | The GainPeak symbol concept (BRAND-001) | Every derived asset |
| **D3** | Wordmark: live Geist text (no file, matches today's lockup) or a custom SVG wordmark | BRAND-002 |
| **D4** | Brand colour: keep the current blue, or a new palette (needs your review; changes tokens, and the splash colours need a native build) | Symbol colour, icon |
| **D5** | Icon background (dark like today, light, or brand colour); whether to add dark and tinted variants | ICON-001…003 |
| **D6** | Photo source: licensed stock, your own shoot, or AI-generated. Keep any of the six old photos (only with licence proof)? | PHOTO-* |
| **D7** | Photo bands always dark in both themes (recommended) | Landing build |
| **D8** | Which sections get photos (recommended: boundary, effort band, closing call to action; no hero photo) | PHOTO-004/005 |
| **D9** | Demo handles for the new screenshots (`gainpeak_demo_*` once "gainpeak" is reserved) | SHOT-001 |
| **D10** | Historical text: past What's New entries, the "Overload 2.0" name in Help and the invitation, docs and boards. **Recommendation:** rewrite only what users still see; leave docs alone. | Copy work |
| **D11** | Domain, support email, legal name, App Store name | Later, not assets |
| **D12** | A distinct dev-build icon (optional BRAND-003) | Optional |
| **D13** | Rename the export file to `gainpeak-export…json`? | Copy work |

## 11. Recommended order

1. **Decide D1, D3, D4 and D5.** These are quick, and they fix the brief text.
2. **Symbol:** explore with BRIEF BRAND-001, then redraw the chosen concept as a clean vector. Validate it at 16, 22 and 1024 px on dark and light backgrounds.
3. **Wordmark (only if D3 = custom):** BRIEF BRAND-002, from real font outlines.
4. **Hand back BRAND-001/002.** I derive the icon, splash, marks, favicons and manifest icons (§5) and send you a contact sheet. You approve ICON-001 on a **staging dev build on your iPhone** (a new native build is needed for the icon and splash anyway).
5. **Photos:** BRIEFS PHOTO-001…003 (+ licence notes). Hand back the masters; I produce the wide and tall crops for your approval.
6. **Implementation** (the separate prompt): rebrand, Balanced, the corrections, the photo bands and lb/kg.
7. **Last, from the finished staging app:** recapture the 18 screenshots and the OG image with the existing scripts, then you check them (provenance checklist).

**How to hand files back:**
- Put the masters in one folder outside the repository (for example `~/Desktop/gainpeak-assets/`), with `photo-licences.md` beside them, and tell me the path.
- I'll open and check every file before using any of it: format, size, alpha, colour profile and metadata.
- Nothing is committed until you approve the derived set.
