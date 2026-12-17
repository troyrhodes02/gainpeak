# GainPeak 2.0 · E — Rebrand, Balanced Design, Corrections & Weight Units (runbook)

What you do outside the codebase for phase E. Runs do everything else on `staging` and `overload-dev`. **Nothing here authorizes Production** (OD-14 stands; spec §1).

## 1. Staging (done by the runs, listed for your record)

| Slice | What lands on staging | Your device impact |
|---|---|---|
| E0 | Governance docs, the masters in `docs/rebrand/gainpeak/source/`, the Balanced handoff in `docs/design/round3/`, OD-17 and OD-18, skills, CLAUDE.md and the A4c upstream amendments | None |
| E1 | GainPeak tokens, icons, splash, name, lockup, progress-card mark | **A new staging development build** (§2) |
| E2–E6, E8 | Balanced screens, UX-02/03, copy, pagination, You, tours, kg | Staging OTAs on the new runtime |
| E7 | Landing photo bands | Web only |
| E8a | Migration `9y_weight_units` on **overload-dev only**, after an independent migration review | None |
| E9 | Real screenshots and the OG image from staging, closeout | Web only |

Your root files (`gainpeak-symbol-master.svg`, the three `photo-*-master.jpg`, `photo-licences.md`, `overload-round3-handoff/`) stay untracked and untouched. The committed copies in `docs/` are the permanent record (RD-E-5).

## 2. Install the new staging development build (after E1)

The app icon, splash, display name ("GainPeak Dev") and the photo permission text are compiled into the app. E1 also bundles Geist Light (300) for the greeting and changes the splash colours, so the runtime fingerprint moves. Older development builds stay on their last compatible OTA and won't show phase E.

1. When the E1 PR says the staging development build is ready, open its EAS link on your iPhone and install it. It replaces "Overload Dev" (same bundle ID `app.overloadtraining.dev`, so sign-in and settings carry over).
2. Check on the Home Screen: the GainPeak Dev name, the charcoal icon with the blue Twin Peak, and the dark and tinted variants (long-press the Home Screen → Edit → Customize → Dark, then Tinted).
3. Open the app in light and dark: the splash is the symbol on off-white / charcoal.
4. You → Settings → Diagnostics: confirm the staging API origin and the runtime that the E1 PR names.
5. Later OTAs (E2 onward) target this runtime. If a PR says "published to staging", reopen the app twice to pick it up.

Nothing here touches TestFlight, the `production` channel or App Store Connect.

## 3. Focused acceptance pass (placeholder, completed at closeout)

E9 replaces this section with the exact checklist, limited to what phase E changed. It will cover at least:

- [ ] **Brand:** name, icon (light, dark, tinted), splash, Today mark, sign-in, web favicon, tab icon, Add to Home Screen icon, manifest, progress cards, OG image.
- [ ] **Balanced Today** against `docs/design/round3/shots/r3a-today-*` (light and dark), with the Spotlight, invitation, rest-day and in-progress states still present.
- [ ] **Balanced Workout** against `r3a-workout-*` and `r3a-workoutKb-*`: numerals centred, no jump on focus, weight and reps symmetrical, long values fit; no "Next" on upcoming sets; Up next, All exercises, Add exercise, swipe, Log set and Finish unchanged.
- [ ] **Other screens** look Balanced and work as accepted, including desktop.
- [ ] **Pagination:** History workouts with month and year filters, Exercise History rep records and sessions, Plan library, friends, shared; back from a detail restores the page.
- [ ] **You:** three blocks + View all blocks, four workouts + View workout history, "Goals" on one line.
- [ ] **Tours:** started from Help, each returns to Help on finish, skip and dismiss.
- [ ] **Landing:** three photo bands, readable in light and dark, at phone and desktop widths.
- [ ] **Effort photo lettering (RD-E-89):** on the effort band, confirm the faint generated pseudo-lettering on the lifter's belt and the nearest plate is acceptable as it is. It is not retouched without your approval; if you want it removed, supply a corrected master under the same name.
- [ ] **Weight units:** switch to kg and back; a kg set reads back exactly; history, records, goals and cards follow; nothing logged changes.
- [ ] **Entitlements:** "Pro — Complimentary" on your account; genuine Free on the non-staging preview; nothing starts a checkout.
- [ ] Reduce Motion, Reduce Transparency, larger text, light, dark and system.

## 4. Owner decisions (none blocks staging)

| # | Decision | Default until you decide |
|---|---|---|
| OQ-E-1 | **Photo resolution.** The masters are 1672 × 941, not the 3840 × 2160 the brief asked for. If the bands look soft on a large display, supply higher-resolution originals under the same names in `docs/rebrand/gainpeak/source/` and a run reruns `npm run brand:photos` (`scripts/brand/derive-photos.mjs`). | Ship at source resolution, never upscaled (RD-E-30) |
| OQ-E-2 | **Legal identity.** The privacy policy and terms will name the service "GainPeak (formerly Overload)" at first mention, with their dates unchanged. Before Production, decide the legal name, the effective date and the support address. | Dates and support address unchanged (RD-E-50) |
| OQ-E-3 | **Contrast shades.** Text-bearing blue `#2563EB` (buttons, today) and, after E0's check (design.md §4.5), light-mode link blue `#1D4ED8` and light-mode green text `#166534`. All are shades of the approved blue and green families, chosen so text passes 4.5:1. Confirm them in the acceptance pass. | Use them |
| OQ-E-4 | **External branding** (§5). | Deferred |

## 5. Deferred external branding (not done by any run)

Each needs your separate authorization; none is part of phase E:

- **Domain:** `overloadtraining.app` stays. No GainPeak domain is invented.
- **Support email:** `support@overloadtraining.app` stays in the product.
- **Supabase Auth:** email templates, the sender name (`sender_name` is commented out in `apps/web/supabase/config.toml`) and the SMTP "from" name, on both projects' dashboards.
- **Stripe:** product name, statement descriptor, Checkout and Customer Portal branding.
- **App Store Connect:** app name, subtitle, icon, screenshots, privacy answers and TestFlight "What to Test".
- **Expo/EAS:** the project's display name in the Expo dashboard (identifiers stay: RD-E-60).
- **Discord and any other public profile.**

## 6. Production gates (future; none authorized)

GainPeak 2.0 sits on top of Overload 2.0, which is itself staging-only. These are added to the D runbook's gates G1–G13 (`../o2-d-landing-integration/runbook.md` §3); they do not replace them.

| # | Gate |
|---|---|
| E-G1 | **You approve GainPeak 2.0 (and Overload 2.0) for Production**, in writing. Passing staging tests is not approval. |
| E-G2 | **Migration `9y_weight_units`** on Production in name order, `9x` → `9y` → `9z` (D runbook G10), applied by you from a runbook with a backup immediately before. On `overload-dev`, `9y` is applied after `9z` (already there); E8a's independent migration review confirms that out-of-order application is safe, since `9y` and `9z` touch different columns. |
| E-G3 | **Legal text:** OQ-E-2 decided; privacy policy and terms wording approved. |
| E-G4 | **External branding** (§5) decided, or explicitly deferred past the release. |
| E-G5 | **A new TestFlight build** carries the GainPeak icon, splash, name and permission text; the `production` channel and App Store Connect are your steps. |
| E-G6 | **Mobile API backward compatibility** for pagination (legacy shape without the params) and units (`weightLbs` unchanged, `X-Overload-Weight-Units` absent) against every installed build. |
| E-G7 | **Production demo handles:** `gainpeak_demo_*` are not held on Production (as D's G12 for `overload_demo_*`). |

No run merges into `main`, applies a Production migration, publishes to the `production` channel, builds for TestFlight or changes a Production environment variable.
