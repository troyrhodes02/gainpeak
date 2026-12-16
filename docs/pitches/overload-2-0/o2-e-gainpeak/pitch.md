# GainPeak 2.0 — Complete Rebrand, Balanced Design, Post-Acceptance Corrections & Staging Integration (owner brief)

> The owner's brief, received 2026-12-16, recorded verbatim apart from this note. It is the pitch for phase E of the Overload 2.0 program. Decisions taken on the owner's behalf are in [spec.md](spec.md) under Resolved Decisions.

## Mission

We are completing the transition from **Overload 2.0 to GainPeak**.

The owner has completed the main physical iPhone and desktop web acceptance round, approved the GainPeak identity, supplied the required brand assets, and obtained the original Round 3 Balanced design source and screenshots.

Your assignment is to implement the **complete approved GainPeak rebrand and consolidated post-acceptance correction program**, integrate the changes into `staging` through the repository's established review process, and prepare one focused final owner acceptance pass.

**This is an implementation assignment—not another audit, speculative design exercise, or planning-only assignment.**

Work through the approved scope autonomously. Follow existing development, design-governance, ticketing, branching, review, migration, and testing requirements. Make ordinary engineering decisions without repeatedly interrupting the owner.

Do not invent missing creative decisions, disregard blockers, or interpret staging approval as Production authorization.

The desired outcome is a coherent, fully functional **GainPeak 2.0 staging application**, retaining everything that passed Overload 2.0 acceptance while implementing the approved visual identity, corrections, and weight-unit feature.

---

# 1. Governing documents and repository safety

Before editing, read and follow the applicable repository instructions, including:

- `CLAUDE.md`.
- Architecture, product brief, PRD, and current project instructions.
- Overload 2.0 design governance, specifications, previews, and acceptance records.
- Owner test and release guide.
- Branching and release workflow.
- The documented A4c weight-unit design and migration plan.
- GainPeak asset/media audit, if stored in the repository.
- Applicable design skills and platform-specific UI conventions.

Inspect the actual working tree and current `staging` state. Do not assume every path from an earlier audit remains unchanged.

The GainPeak asset audit was performed against staging commit `b90686fb` on December 16, 2026. Its findings are useful evidence, not a substitute for inspecting the current checkout.

## Hard safety requirements

- Development base and integration target: **`staging`**.
- Use reviewable branches and PRs under the established repository workflow.
- Preserve the owner's root `.env`, credentials, local state, fixtures, and unrelated files.
- Preserve existing uncommitted and untracked work.
- Do not run `git stash`, `git clean`, destructive resets, or discard unrelated changes.
- Do not overwrite the owner's supplied source assets.
- Do not modify Production databases, configurations, billing, or environments.
- Do not merge into `main`.
- Do not initiate Production OTA, Production EAS, App Store, or TestFlight releases.
- Do not change external provider settings, domains, OAuth, Supabase Auth dashboards, Stripe, or live integrations without separate authorization.
- Do not rename infrastructure identifiers merely to match the public brand.

Staging-only database migrations may be performed through the repository's established review and safety gates, targeting `overload-dev` exclusively.

**The owner's untracked root assets and extracted design references are intentional inputs to this assignment. They are not disposable temporary files.**

---

# 2. Approved GainPeak identity — authoritative decisions

These decisions are locked for implementation.

## Product name

**GainPeak**

Exact capitalization: capital G and P, all remaining letters lowercase, one word.

Use GainPeak consistently across the user-facing web and native applications.

Use **GainPeak 2.0** only where an explicit versioned product reference is appropriate.

## Brand symbol

**Concept 01 — Twin Peak**

The approved source is:

`gainpeak-symbol-master.svg`

Its actual vector geometry is authoritative.

- Do not redesign it.
- Do not regenerate it.
- Do not recreate it from a screenshot.
- Do not replace it with a generic mountain symbol.
- Do not add glows, gradients, shadows, bevels, or 3D effects to the symbol itself.
- Preserve its approved proportions and silhouette.

## Approved palette

| Role | Value |
|---|---|
| Primary blue | `#3B82F6` |
| Accent green | `#22C55E` |
| Charcoal | `#101114` |
| Off-white | `#F5F5F5` |

These values supersede Overload's previous brand colors where those colors express brand identity.

Implement them through semantic design tokens shared appropriately between web and native.

Preserve accessibility contrast, warning/error states, chart meaning, and light/dark appearance.

Use green intentionally as an accent or appropriate positive/progression indication. It is not a requirement to recolor every button, chart, or metric green.

Do not introduce an unrelated blue or additional brand palette.

## Wordmark

Render **GainPeak** as live Geist text beside the approved Twin Peak symbol.

No custom wordmark SVG is required.

Preserve Geist as the primary product typeface.

## App icon

Use the approved Twin Peak symbol on a dark background, preferably GainPeak charcoal `#101114`.

The primary iPhone icon must be:

- 1024×1024.
- Opaque PNG.
- Square canvas.
- No baked-in rounded corners.
- No text.
- No prominent glow.
- Correctly optically centered.
- Legible at small Home Screen sizes.

Derive supported dark/tinted icon variants where appropriate.

## Photography

The three owner-approved photographs are AI-generated, intentionally right-weighted, and already supplied locally.

Do not regenerate them.

Create optimized responsive crops from those exact masters and maintain their intended compositions.

## Visual design

**Round 3 — Balanced, Variation A (`r3a`)** is the approved visual language.

This explicitly supersedes the earlier Layered/Variation C decision.

Balanced styling must be applied to the current functioning Overload 2.0 application—not by restoring obsolete preview layouts.

---

# 3. Locate both owner-provided handoffs before editing

Two distinct asset/reference handoffs are now present in the repository.

## 3.1 GainPeak source assets

The project root contains the approved symbol, three original photographs, and provenance file.

Expected filenames:

- `gainpeak-symbol-master.svg`
- `Moody Industrial Strength Gym.jpeg`
- `Powerful Back Squat in Dramatic Gym Lighting.jpeg`
- `Moody Gym Gear in Dramatic Light.jpeg`
- `photo-licences.md`

Verify the actual filenames rather than assuming.

## 3.2 Round 3 Balanced source handoff

The owner downloaded and extracted:

`overload-round3-handoff.zip`

Its unzipped contents are in the repository root.

The handoff should contain:

- `README.md` — original design decisions and guidance.
- `concepts/r3.js` — original design source, including `r3a`.
- Sample data and icons.
- Six screenshots under `shots/`:
  - Today, light.
  - Today, dark.
  - Active Workout, light.
  - Active Workout, dark.
  - Active Workout with numeric keyboard open, light.
  - Active Workout with numeric keyboard open, dark.

**Discover the actual extracted directory structure. Do not assume the files were moved to `docs/design/round3/` already.**

Check for conflicts with existing repository files before organizing the handoff permanently.

Preserve the original reference material, README, screenshots, sample data, and source.

If any item is absent, identify it precisely and continue safe independent work. Do not fabricate a replacement design reference.

---

# 4. Asset validation and exact photograph renaming

Perform the asset validation before deriving platform files.

## 4.1 Rename the JPEG masters

The owner explicitly wants Claude Code to do this.

Use these intended mappings:

| Original name | Final canonical name |
|---|---|
| `Moody Industrial Strength Gym.jpeg` | `photo-boundary-master.jpg` |
| `Powerful Back Squat in Dramatic Gym Lighting.jpeg` | `photo-effort-master.jpg` |
| `Moody Gym Gear in Dramatic Light.jpeg` | `photo-closing-master.jpg` |

Before renaming, visually inspect all three and confirm the content matches the intended landing sections.

If any mapping is wrong, report it and use the correct visual association.

`.jpeg` and `.jpg` are the same file format. Do not re-encode the images merely to change the extension.

Rename without overwriting existing destination files, and preserve provenance.

Update `photo-licences.md` to reflect the canonical filenames while retaining the original origin details.

## 4.2 Validate the SVG

Check that:

- The file parses as valid SVG.
- Its geometry is real vector paths/shapes, not a raster embedded in an SVG wrapper.
- There are no external references, unsafe scripts, or unexpected text elements.
- The approved Twin Peak geometry is preserved.
- The intended solid blue is `#3B82F6`.
- It renders correctly on charcoal and off-white.
- It remains recognizable at 16, 22, 32, 40, and 1024 px.
- No clipping, unintended whitespace, or fragile details damage legibility.

If the master has a technical defect, distinguish correction of the file structure from redesigning the approved artwork. Do not independently alter the logo's shape.

## 4.3 Validate the photographs

For each original file, verify:

- Actual JPEG encoding.
- Actual pixel dimensions.
- At least 3840×2160 pixels for the intended 16:9 master.
- Color-space/profile compatibility with sRGB.
- Appropriate orientation.
- No alpha.
- Integrity of decoded image data.
- No obvious watermarks, visible logos, readable brand names, or unintended generated text.
- Realistic equipment and anatomy where relevant.
- Sufficient content for right-weighted desktop and portrait mobile crops.
- Genuine source-resolution status rather than assuming an upscaled image is natively 4K.

The owner reports the photos are 4K, but their actual local dimensions have **not yet been independently validated**.

Report the measured results.

If color conversion or metadata cleanup is necessary for derived images, perform it nondestructively and retain the originals.

Do not independently regenerate the photographs if they fail review.

## 4.4 Validate provenance

Read `photo-licences.md`.

Confirm it records the AI-generated origin, tool information where known, relevant source/reference details, and any limitations.

Do not invent model releases, legal permissions, or provenance.

## 4.5 Preserve approved source assets

Keep one permanent, organized copy of each approved master and provenance record in a documented source-asset location.

Avoid unnecessary duplicate committed masters.

Do not delete or overwrite the original owner files during the integration process.

Report the permanent locations in the final handoff.

---

# 5. Authentic Balanced design implementation

## 5.1 Source of truth

Read the extracted Round 3 `README.md` and the actual **`r3a` Balanced variation** within `concepts/r3.js`.

Inspect all six supplied screenshots.

The old artifact URL is supporting provenance:

https://claude.ai/artifact/RtWjYm41kZdJdVFMjK16wt#variations

**The local source files and screenshots are the authoritative implementation references. You no longer need to rely on browser access to the artifact.**

Only Variation A — Balanced is approved.

Do not select Airy or Layered.

## 5.2 Extract the real design rules

Use the actual source and screenshots to document:

- Typography and hierarchy.
- Geist weights and numeric treatment.
- Spacing and visual density.
- Card backgrounds and surfaces.
- Border widths and colors.
- Radii.
- Shadows and elevation.
- Gradient treatments.
- Primary and secondary buttons.
- Input and numeric controls.
- Icon treatment.
- Progress rings.
- Charts and supporting indicators.
- Light/dark differences.
- Workout editing and focused-input styling.

Avoid inventing values that can be read from the source.

**Do not copy the preview HTML/CSS into the application wholesale.** Adapt the design to existing production-quality React/Next.js and Expo components.

## 5.3 Supersede the recorded Layered decision

The existing repository decision OD-1 selected Layered, Variation C, and said Balanced was not selectable.

The owner has explicitly reversed that choice.

Create a new recorded design decision or approved amendment that supersedes OD-1:

**GainPeak uses Round 3 Balanced, Variation A, adapted to the current Overload 2.0 implementation and the GainPeak palette.**

Keep OD-1 as historical evidence rather than rewriting its original decision.

Move or copy the extracted reference handoff into an appropriate permanent location, preferably `docs/design/round3/`, while preserving the original source and screenshots.

Update relevant design-system skills, design governance, and current component references.

## 5.4 Today visual checkpoint

Start the styling migration with the current Today screen, using the supplied `r3a-today` light/dark references.

Identify:

1. Existing components that need visual changes.
2. Shared tokens or primitives requiring adjustment.
3. Layout differences between the old design preview and current application.
4. Features present in the current application but absent from the old reference.
5. Any genuine conflicts between Balanced and current functionality.

Apply the **Balanced visual treatment** while retaining the current Today information architecture, data fetching, components where feasible, and interactions.

Compare implementation screenshots to the actual references in both themes.

The goal is to preserve current functionality and feature placement while matching the approved visual language.

## 5.5 Active Workout visual checkpoint

Then migrate the current active workout screen using:

- `r3a-workout`, light/dark.
- `r3a-workoutKb`, light/dark.

The focused numeric-input references are especially important.

At the same time, implement UX-02 and UX-03:

- Center focused weight/rep numerals vertically.
- Slightly reduce size if needed.
- Keep weight/reps visually symmetrical.
- Avoid focus/unfocus layout shifts.
- Remove misleading upcoming-set-row `Next` text.

Preserve logging, steppers, exercise swiping, All Exercises, Add Exercise, Up Next navigation, and Finish.

Compare keyboard-open and keyboard-closed states.

## 5.6 Other native and web screens

The original handoff includes direct screenshots of Today and Workout, **not the complete current app**.

Extract the design rules from those references and apply them conservatively throughout:

- History.
- Plan.
- Goals.
- You.
- Friends.
- Settings.
- Help.
- Exercise details.
- Plan Builder.
- Summaries.
- Billing/access.
- Marketing components where compatible.

Do not claim exact reference-screen fidelity for screens not represented in the handoff.

The ZIP also excludes desktop boards. **Preserve the accepted desktop layouts** while adapting their styling to Balanced and GainPeak.

No old preview screen may replace current functionality.

## 5.7 Design safeguards

- Maintain light, dark, and system appearance.
- Honor Reduce Motion.
- Honor Dynamic Type/larger text.
- Preserve Reduce Transparency behavior.
- Maintain clear focus and active states.
- Avoid the previously disliked exaggerated blue glow.
- Keep visual hierarchy consistent across platforms.

---

# 6. Derive all GainPeak platform assets

Use `gainpeak-symbol-master.svg` as the sole authoritative symbol master.

The asset audit's derivation matrix governs the required outputs.

## Native iPhone

Produce and integrate at least:

- `apps/mobile/assets/brand/gainpeak-icon.png` — 1024×1024 opaque PNG.
- `gainpeak-splash.png` — transparent splash mark.
- `gainpeak-mark.png` — separate transparent in-app mark.
- Optional supported dark/tinted icons if compatible with the current Expo SDK and approved visual treatment.

Update asset references in `apps/mobile/app.config.ts`.

Update user-visible display names:

- Main application: **GainPeak**.
- Development application: **GainPeak Dev**.

Update photo/camera/media permission strings where they mention Overload.

Preserve existing bundle identifiers and EAS identities.

Because icon, splash, display name, and native permission strings are compiled into the app binary, the owner will need a **new staging native development build** before validating them on the iPhone.

Do not publish or distribute Production/TestFlight builds.

Keep in-app marks separate from compiled splash resources so later JS-only visual changes can use staging OTA updates where appropriate.

## Web

Generate and integrate:

- `gainpeak-mark.svg`.
- Transparent raster mark for canvas use.
- Multi-size `favicon.ico`.
- Modern Next.js `icon.svg`.
- 180×180 Apple touch icon.
- 192×192 and 512×512 PWA icons.
- 512×512 maskable PWA icon.
- Updated web manifest and metadata references.

Remove the old oversized favicon implementation after validating replacement behavior.

Do not bake rounded corners into icon source images intended for platform masking.

## Progress cards and social compositions

Update:

- Shared progress-card renderer.
- Canvas-based mark references.
- Generated render source where applicable.
- Relevant branded fixtures.
- Shared GainPeak text.
- Tests.

Do not change logged training data, record calculations, or sharing/privacy behavior.

## Retire obsolete assets

Once replacements are integrated and references are verified, retire unused Overload-branded asset files where appropriate.

Do not remove historical reference boards or source evidence.

---

# 7. Complete user-facing Overload → GainPeak rebrand

The earlier audit found approximately 320 non-comment source lines mentioning Overload across web, shared, and native code.

Perform a careful user-facing brand audit, not a blind global replacement.

Update relevant:

- Navigation and application chrome.
- Today and profile header.
- Sign-in and account-management screens.
- Help articles.
- Guided tours.
- Contextual Help.
- What's New and invitations.
- Marketing and pricing copy.
- Web metadata.
- Web manifest.
- User-visible billing/access copy.
- Progress cards and sharing.
- Relevant error/support messaging.
- Export filename.
- Native display name and permission copy.

Use `GainPeak` capitalization consistently.

## Preserve history appropriately

Current help content and active onboarding should use GainPeak.

Historical release notes, design records, and legacy documentation should retain context rather than being falsified.

Only rewrite old historical wording where necessary to avoid confusing current users, and preserve factual history.

## Export naming

Use a user-visible filename such as `gainpeak-export-…json`.

Preserve backward compatibility for older Overload export files and account-import contracts.

## Reserved usernames

Keep `overload` protected where appropriate and additionally reserve `gainpeak` and relevant brand impersonation variants.

## Preserve technical identifiers

Do **not** automatically rename:

- iOS bundle identifiers `app.overloadtraining` / `app.overloadtraining.dev`.
- EAS slug, project ID, channels, update destinations.
- Existing URL schemes.
- `X-Overload-App-Version`.
- Secure-storage and local-storage keys.
- npm workspace/package names.
- `OVERLOAD_*` environment variables.
- Native module identifiers.
- Internal font identifiers.
- Supabase project identifiers.
- Vercel project names.
- Database schema/enums.
- Prisma migration history.
- GitHub or Linear project identifiers.

These existing identifiers preserve app updates, deep-link compatibility, auth sessions, and stored preferences.

## External branding deferred

Do not change domains, support email, Supabase Auth dashboard templates, Stripe products, statement descriptors, App Store Connect listing, or live provider settings.

Do not invent a GainPeak domain.

Review legal/policy text carefully. Changing a display brand does not automatically authorize replacing the legal entity, contractual identity, or privacy-policy effective date.

List deferred external-branding work in the final report.

---

# 8. Landing-page photography integration

The owner enthusiastically approved the redesigned landing-page structure but wants the original atmospheric photographic treatment restored selectively.

The new photography must complement the existing modern layout rather than replace its product screenshots.

Use the supplied, validated masters.

## PHOTO-001 — Boundary

`photo-boundary-master.jpg`

Place behind the **“What GainPeak won't do”** section.

Full-bleed dark photographic treatment with readable text on the left.

## PHOTO-002 — Effort

`photo-effort-master.jpg`

Introduce an immersive band between **“The call”** and **“Every set.”**

Use concise messaging grounded in the current product.

Preserve overall page rhythm and existing feature claims.

## PHOTO-003 — Closing

`photo-closing-master.jpg`

Use behind the final sign-up CTA.

Maintain readable buttons, headline, and focus states.

## Crop and rendering requirements

Produce appropriate derived WebP crops:

- Wide desktop/tablet: approximately 2560×1440.
- Tall phone: approximately 1080×1620.

Use separate art-directed crops rather than naive centered crops.

Preserve the source images' right-weighted subjects.

Keep desktop text-safe space primarily on the left and mobile text-safe space in the upper portion.

Use CSS gradient scrims in both light and dark themes.

Do not permanently darken the master JPEGs.

Do not add new backdrop blur that conflicts with accessibility requirements.

Maintain image optimization, responsiveness, and reasonable loading performance.

Decorative bands should not create redundant spoken content for screen readers.

Do not add the optional hero or Gyms photographs in this scope.

---

# 9. UX-02 — Workout numeric-field alignment

The owner reported that values like `225 lb` and `10 reps` sit too high within focused native input fields.

Implement:

- Proper vertical centering.
- Slightly smaller numeric type if needed.
- Symmetrical weight/rep treatment.
- No jumps when focus changes.
- No clipping for multi-digit values.
- Correct keyboard behavior.
- Compatibility with larger accessibility text.
- Preservation of all existing editing and logging functions.

Use the `r3a-workoutKb` references as an important visual checkpoint.

---

# 10. UX-03 — Remove misleading upcoming-set “Next”

Future set rows currently display a trailing `Next` label that looks tappable.

Remove that label.

Set numbering already communicates the sequence.

**Do not remove actual next-exercise navigation, Up Next information, Log Set, or Finish.**

---

# 11. PAG-01 — Explicit pagination throughout potentially long lists

This is a high-priority UX requirement.

The owner does not want infinite scrolling, endlessly expanding lists, or cumulative Load More behavior.

For collections that can grow substantially, show a **bounded number of items per page** and provide explicit pagination controls.

Example:

`Previous · 1 · 2 · 3 · Next`

Changing pages must replace the displayed items, not append more.

## App-wide audit

Inspect at minimum:

- History → Workouts.
- Exercise History → Rep Records.
- Exercise History → Sessions.
- Other unbounded exercise records.
- Plan libraries.
- Saved blocks and archives.
- Shared items.
- Friends and friend requests.
- Profile-related collections.
- Other long-lived user-facing records.

Don't paginate genuinely short lists, concise previews, or charts where pagination is inappropriate.

## History Workouts

Required:

- Numbered fixed-size pagination.
- Month filter.
- Year filter.
- Stable chronological sort.
- Bounded backend queries.
- Clear empty/loading/error states.
- Preservation of relevant filter/page state when navigating to details and back.
- Mobile-friendly pagination.

Preserve the already accepted History Calendar layout.

## Exercise History

Required:

- Pagination for Rep Records.
- Pagination for Sessions.
- Pagination for other genuinely unbounded adjacent history sections.

Keep historical values and record calculations correct.

## Quality requirements

- Deterministic ordering.
- No duplicate or missing records.
- Correct page counts/filter interactions.
- Appropriate default page size.
- Accessible controls.
- Server-side bounds.
- Good performance with multi-year datasets.
- Web/native parity where the same collections exist.

Document a pagination inventory showing screens audited, decisions, page sizes, backend approach, and intentional exceptions.

---

# 12. PROFILE-01 — Compact Blocks preview

On You, do not display an unbounded block archive.

Show only a few meaningful recent/relevant blocks, with **View all blocks** leading to a dedicated paginated collection.

Reuse existing Plan Library navigation when appropriate.

Preserve permissions, access, and block details.

---

# 13. PROFILE-02 — Simplify profile workouts

The owner questioned the value of showing entire months of workouts on You when History already owns the full workout archive.

Replace the expanding workout section with approximately three or four **Recent workouts**.

Provide a clear **View workout history** action.

Keep full browsing and filtering in History.

Apply strict privacy boundaries to friend-facing profiles; do not expose detailed training records just because the owner's personal preview displays them.

---

# 14. PROFILE-03 — One-line goal statistic

The `Goals achieved` stat currently wraps awkwardly onto two lines.

Change its label to **Goals**, preserving the achieved-goals count.

Keep it visually one line under ordinary conditions while respecting accessibility text scaling.

Do not substitute an unrelated statistic.

---

# 15. HELP-01 — Guided tour improvements

Help articles and search passed acceptance testing. Preserve them.

Some guided tours, however, feel slow and clunky.

Audit all five tours for:

- Unnecessary route changes.
- Component mount delays.
- Focus/target discovery issues.
- Transition pacing.
- Skip, dismiss, and finish behavior.
- Accessibility.
- Reduced-motion support.
- Preservation of active workout state.

**Mandatory:** Tours launched from Help Center must return to Help Center on completion or dismissal, rather than the You home screen.

Preserve replayability.

Simplify or consolidate redundant tours if justified, without rebuilding the entire Help system.

---

# 16. FEAT-01 — Implement app-wide lb/kg preference (A4c)

This is the outstanding functionality gap from Overload 2.0.

Review the actual A4c design, implementation plan, migration and acceptance criteria before coding.

Implement the approved lb/kg preference throughout web and native.

Cover relevant:

- Settings and account preference.
- Workout weight inputs.
- Native weight steppers.
- Workout summaries.
- History.
- Exercise records.
- Goals.
- Progress views.
- Training blocks where weights are shown.
- Shares, exports, and imports.
- Shared API/calculation behavior.

## Data integrity

- Preserve canonical storage semantics documented by A4c.
- Never reinterpret historical logged weights after preference changes.
- Avoid double conversion and rounding drift.
- Respect documented display precision and input increments.
- Keep goals and records numerically consistent.
- Preserve old client compatibility.
- Keep Free logging and export fully functional.

Review proposed staging migration `9y_weight_units` in relation to the current schema and applied migrations.

Apply only to `overload-dev` after the required independent migration review and staging safety gates.

Do not run any Production migration.

Implement tests for round trips, historical data, legacy behavior, and mixed-unit presentation.

---

# 17. Entitlements and Free/Pro verification

The owner successfully tested genuine Free-tier functionality on a separate web preview because the normal staging environment can grant complimentary Pro access broadly.

Main account label:

**Pro — Complimentary**

Do not arbitrarily change it to “Pro — included for everyone.”

Verify:

- Genuine Free.
- Complimentary Pro.
- Staging included-Pro override.
- Relevant paid/promotional cases.

Preserve proper gating of Pro progression features while ensuring Free retains workout logging, history, plan building, goals, gyms, friends, sharing, and export as currently intended.

Avoid global staging entitlement changes.

Do not start a checkout or create a test subscription merely to exercise gating.

The native Free-tier scenario remains unverified on a physical iPhone. Report the limitation or establish a safe controlled test without affecting the owner's existing account or Production.

---

# 18. Preserve the functionality already accepted

The owner completed an extensive hands-on acceptance round.

The following areas passed and should not regress:

- Today and navigation.
- Workout logging.
- Set editing.
- Exercise swiping.
- All Exercises navigation.
- Add Exercise for planned workouts.
- Completed workout summaries and History.
- Native plan creation and activation.
- Active plan editing and scheduling protections.
- Exercise records and progression history.
- Goals and Spotlight.
- Profile and Friends.
- Cross-account social privacy and revocation.
- Help articles and search.
- Complimentary Pro display.
- Genuine Free web behavior.
- Light, dark, and system appearance.
- Reduced motion and larger text.
- Desktop web application.
- Landing-page structure.

Do not replace these workflows with old preview versions.

Regressions are blockers even if visual screenshots look closer to the original Balanced board.

---

# 19. Real screenshot and social-image capture must happen last

The asset audit identified 18 landing-page screenshots, a 1200×630 Open Graph image, and existing capture scripts.

These must be captured from the **actual finished GainPeak staging application**, after:

- New branding is integrated.
- Balanced styling is applied.
- Corrections are finished.
- Relevant data and responsive layouts are stable.

Do not generate fake product screenshots.

Use existing capture scripts and controlled demo fixtures.

Update screenshot provenance, file references, alt text, and tests.

Where appropriate, replace obsolete demo handles with `gainpeak_demo_*` while respecting reserved-name and fixture rules.

Regenerate the Open Graph preview from the approved symbol and actual staging screenshots.

Regenerate branding-related card-video fixtures as needed.

---

# 20. Testing and verification gates

Run the applicable test suites and add coverage for changed behavior.

## Assets and branding

- SVG validation.
- Image dimensions and color profiles.
- Opaque/transparent PNG requirements.
- Icon masking and safe area.
- Favicon and manifest paths.
- Asset optimization.
- Correct photography crops.
- No broken images.
- No outdated user-visible brand strings.
- Correct native display name.
- Preserved identifiers and storage compatibility.

## Visual design and accessibility

- Balanced reference fidelity.
- GainPeak token consistency.
- Light/dark/system.
- Reduced motion.
- Reduce Transparency.
- Dynamic Type and larger text.
- Screen reader labels.
- Touch targets.
- Contrast.
- Keyboard/focus layout.

## Functional regression

- Logged-set integrity.
- Workout completion.
- Added exercises.
- Plan activation and edits.
- Goals and records.
- Friend privacy.
- Free/Pro gates.
- Export/import.
- lb/kg.
- Deep-link compatibility.
- Existing native clients.

## Pagination

- Empty, single-page, multi-page.
- Large training histories.
- Month/year filtering.
- Stable sort.
- No missing/duplicate records.
- State restoration.
- Backend query bounds.
- Web/native behavior.

Use the established lint, typecheck, unit, integration, and end-to-end checks.

Review visual comparisons where tooling permits.

Do not claim physical-device verification unless it was actually performed.

---

# 21. Implementation stages

Complete the full approved program in reviewable staging changes.

Suggested order:

## Phase A — Inputs and governance

- Inspect current checkout.
- Validate five owner-supplied source files.
- Rename JPEG masters.
- Read the complete Balanced handoff.
- Inspect `r3a` source and six screenshots.
- Organize original source references permanently.
- Establish GainPeak brand tokens.
- Formally supersede OD-1.

## Phase B — Visual foundation

- Derive symbol/icon/splash assets.
- Update web/native brand components.
- Apply GainPeak palette.
- Implement Balanced Today styling.
- Implement Balanced Workout styling and input refinements.
- Apply Balanced to remaining screens.

## Phase C — Pagination and profile UX

- Audit long-lived lists.
- Implement bounded server-side pagination.
- Add History month/year filters.
- Update Exercise History.
- Simplify Blocks and Workouts on You.
- Fix the Goals label.

## Phase D — Help and landing

- Fix guided-tour behavior.
- Integrate all three photography bands.
- Validate responsive crops and contrast.

## Phase E — Weight units

- Complete A4c.
- Review and apply the staging migration where safe.
- Validate historic logged weights and calculations.

## Phase F — Full rebrand completion and QA

- Audit visible copy and metadata.
- Rebuild real screenshots and social preview.
- Update test fixtures and baselines.
- Run integrated regression tests.
- Verify entitlements.
- Produce final staging report and targeted owner test checklist.

Modify sequencing for legitimate dependencies, but do not omit approved scope.

Use the existing pitch/spec/preview/ticket process where necessary. Don't create redundant proposals for already approved decisions.

Proceed through routine implementation steps without unnecessary owner interruptions.

Do not release to Production.

---

# 22. Final handoff report

When all safe staging work is complete, provide one clear, factual owner-facing report.

Include:

1. Overall status: complete, partial, or blocked.
2. Brand validation: symbol, palette, source files, formats, measured dimensions.
3. Exact renamed JPEG filenames.
4. Permanent source-master and Balanced-reference locations.
5. Balanced design decision and reference fidelity.
6. Web/native brand and icon changes.
7. Visible copy/metadata changes.
8. Internal compatibility identifiers preserved.
9. Landing imagery placement and crop review.
10. Pagination audit inventory and page sizes.
11. Profile, workout UI, and Help fixes.
12. A4c implementation and staging migration status.
13. Entitlement verification and native Free limitations.
14. PRs, merge status, and staging commits.
15. Automated test commands/results and outstanding failures.
16. Real screenshot/OG capture status.
17. Native development rebuild and staging OTA requirements.
18. A concise final owner acceptance checklist focused only on changed areas.
19. Explicit confirmation that Production and unapproved external settings were untouched.
20. Any genuine blockers or unverified items.

Do not hide incomplete work behind a general “all done” statement.

---

# 23. Definition of done

For staging implementation to be complete:

- GainPeak identity is consistently integrated across web/native.
- The real approved Twin Peak symbol is used.
- The four approved color values are correctly applied.
- Three source photos are validated, renamed, and integrated.
- The original Round 3 A source and six screenshots are used.
- Layered design governance is superseded.
- Balanced styling is adapted to the current accepted application.
- Long lists use explicit fixed-size pagination.
- Profile sections are compact.
- Guided-tour return behavior is corrected.
- Workout numeral alignment and misleading Next labels are corrected.
- App-wide lb/kg functionality is implemented and verified.
- Real marketing screenshots and social preview reflect finished GainPeak staging.
- Relevant regression tests pass, or exceptions are disclosed.
- Required new native development build is identified.
- Production remains untouched.
- The application is ready for one **focused owner acceptance pass**, not an unapproved release.

## Final instruction

**Begin by inspecting the owner-supplied assets and the actual extracted Balanced handoff in the current checkout. Then implement the complete approved scope.**

Do not stop after another audit.

Do not request that the owner rename JPEGs or derive platform icons.

Do not redesign approved creative assets.

Do not reconstruct Balanced from memory when its source exists locally.

Do not restore old preview layouts at the expense of accepted functionality.

Do not touch Production.

**Deliver a fully integrated GainPeak 2.0 experience on staging and report precisely what is ready for the owner's final review.**
