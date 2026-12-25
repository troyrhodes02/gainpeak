# GainPeak 2.0 — Premium Experience, Landing-Page Motion & Final UI Refinement

> Owner brief, supplied 2026-12-17 and recorded verbatim below. Phase F of Overload 2.0 (`o2-f-premium-motion`), staging only. Linear milestone "GainPeak 2.0 — F Premium motion & landing concepts" (0391eee3) on P-OVE-1; commits cite "(O2-F)".

## Mission

GainPeak 2.0 has completed its major rebrand, Round 3 Balanced styling migration, functionality corrections, pagination implementation, and lb/kg feature delivery on staging.

The owner has reviewed the results on a physical iPhone and strongly approves the current visual direction.

**Do not redesign GainPeak. Do not replace Balanced. Do not change the approved brand identity.**

The next goal is to elevate the product's perceived quality through deliberate motion, selective glass treatments, smoother transitions, and a significantly more engaging public landing-page experience.

The desired identity is:

**GainPeak — Quiet Strength, Fluid Precision.**

GainPeak should feel modern, premium, calm, and responsive—not like an aggressive, neon-heavy bodybuilding app or a generic SaaS template.

The public landing page may be more expressive and cinematic. The actual workout application should remain calm, exceptionally readable, and fast.

This assignment includes:

1. Three interactive landing-page experience concepts for owner selection.
2. One remaining History pagination-control refinement.
3. Carefully chosen interaction improvements for web/native.
4. Motion, accessibility, responsiveness, and performance standards.
5. A controlled implementation and staging integration process after concept approval.

This is not permission to indiscriminately animate the interface.

---

# 1. Repository context and safety

Read the applicable project instructions and existing design artifacts, including:

- `CLAUDE.md`.
- Current architecture and product specifications.
- GainPeak rebrand/design decisions.
- Round 3 Balanced source and screenshots in `docs/design/round3/`.
- Current landing-page design and source.
- Existing motion and animation utilities.
- Accessibility requirements and tests.
- Branching and release workflow.
- Current staging acceptance and regression documentation.

Inspect the current staging implementation rather than relying on an older design description.

The major GainPeak integration was reported complete at staging commit:

`ca5a9829`

Verify the actual current staging head before starting.

## Hard boundaries

- Work from and target `staging`.
- Follow repository-standard branches, PRs, reviews, and tests.
- Preserve owner working-tree changes and untracked files.
- Preserve root `.env` and local credentials.
- Do not run git stash, clean, or destructive resets.
- Do not touch `main` or Production.
- Do not modify Supabase, Stripe, external provider settings, entitlements, or domain configuration.
- Do not change the approved GainPeak brand assets or logo geometry.
- Do not change existing API contracts, storage keys, bundle IDs, or infrastructure identifiers.
- Do not introduce new paid dependencies or heavyweight animation libraries without clear technical justification and the appropriate approval.
- Do not initiate native Production builds, TestFlight, or App Store submissions.

Use the existing repo's design/preview/approval process.

**Landing-page concept selection is a genuine owner approval gate. Do not implement the final landing-page redesign before that approval.**

---

# 2. Preserve the approved GainPeak identity

The following is already approved:

| Brand element | Required value |
|---|---|
| Product | GainPeak |
| Symbol | Concept 01 — Twin Peak |
| Primary blue | `#3B82F6` |
| Accent green | `#22C55E` |
| Charcoal | `#101114` |
| Off-white | `#F5F5F5` |
| Typography | Geist |
| Visual language | Round 3 Balanced, Variation A |
| App icon | Twin Peak on a dark background |

The owner's current app screens have received extremely positive feedback.

Preserve:

- Existing five-tab navigation.
- Current information architecture.
- Functional layout and content placement.
- Workout logging and editing.
- Training-block management.
- Goals and exercise records.
- History filters and pagination behavior.
- Friends and privacy.
- Free/Pro gates.
- lb/kg functionality.
- Light/dark appearance.
- Accessibility support.
- Existing data flows and persistence.

Do not substitute a new theme, neon highlights, exaggerated glass effects, or heavy shadows.

The landing page should express the same brand more dynamically, not look like a different product.

---

# 3. Creative direction — what we want

## Core objective

Make visitors feel that GainPeak is an unusually polished and thoughtful strength-training product.

The landing page currently communicates the product, but the owner finds the presentation somewhat basic and forgettable.

The new experience should feel:

- Smooth and connected rather than a sequence of disconnected rectangular sections.
- Cinematic without excessive effects.
- Premium without unnecessary decorative complexity.
- Physically grounded in real strength training.
- Modern and lightly glass-inspired.
- Clear enough to explain the actual app within seconds.
- Focused on real screenshots and genuine functionality.

## Design philosophy

**Motion should have purpose.**

Every animation should do at least one of these things:

1. Clarify a relationship between content.
2. Communicate a real user interaction.
3. Provide feedback after a successful action.
4. Establish continuity between sections.
5. Create one memorable marketing moment.

Avoid motion whose only purpose is to prove the animation library can do it.

---

# 4. Phase A — Three interactive landing-page concepts

**Create three distinct, functioning previews for owner comparison before changing the accepted landing page.**

Use the existing design-preview workflow and preview tooling rather than modifying the live marketing route.

Each concept must use:

- The approved GainPeak logo and palette.
- Geist typography.
- Existing truthful product messaging.
- Existing real product screenshots where available.
- The current landing photographs and their approved placements.
- The same primary conversion goals.
- Mobile and desktop responsive layouts.
- Reduced-motion alternatives.

Concepts should be meaningfully different in their treatment of motion, visual rhythm, and transitions—not just different animation speeds.

## Concept A — Cinematic Flow

**Recommended starting direction.**

Focus on seamless transitions and premium storytelling.

Ideas:

- Gentle curved or layered section transitions.
- Photography that reveals naturally as visitors scroll.
- Restrained text stagger on section entry.
- Real app screenshots that rise or settle subtly into place.
- A carefully designed transition from dark photographic bands back into product demonstrations.
- Quiet opacity/depth changes rather than large parallax movement.
- A stable final call to action emerging from a dark photographic background.

This should be smooth, controlled, and visually sophisticated.

Avoid literal melting, water ripples over text, or strong distortion.

## Concept B — Interactive Product Story

Make the application itself the visual centerpiece.

Ideas:

- A small interactive progression demonstration.
- Visitors can select a predetermined sample exercise or result.
- A clearly labeled sample recommendation updates.
- A short visual sequence connects logged sets to a Progress, Hold, or Deload explanation.
- A subtle number odometer for demonstration-only values.
- Meaningful animated state transitions between sample outcomes.
- Real screenshot compositions integrated into a cohesive scroll story.

The demo must use accurate product logic or clearly labeled predetermined examples.

Do not pretend to analyze a visitor's actual workout data.

Do not use invented testimonials, false statistics, or unsupported promises.

## Concept C — Glass & Depth

More visually atmospheric, but still compatible with Balanced.

Ideas:

- A refined translucent marketing header.
- Carefully limited floating glass surfaces.
- Layered product screenshots with subtle depth.
- Slight perspective shifts triggered by scroll position.
- Soft transitions between foreground product captures and background photography.
- Gentle depth hierarchy for key marketing controls.
- A minimal, elegant carousel where it adds value.

Avoid:

- Frosted glass on every card.
- Constant blur animations.
- Unreadable translucent backgrounds.
- Large glowing orbs.
- Aggressive perspective effects.
- Heavy shadows everywhere.

## Preview deliverables

Provide:

1. A working local preview or repository-supported preview route for each concept.
2. Desktop and mobile presentations.
3. Dark and light-mode behavior where relevant.
4. Reduced-motion behavior.
5. A short explanation of what makes each concept distinctive.
6. A concise performance/complexity assessment.
7. A recommendation for the strongest concept or a specific hybrid.
8. Screenshots or short recordings where the existing workflow supports them.

### Approval gate

**Stop after the three concept previews are ready and report their locations.**

Do not replace the current staging landing page until the owner has selected or combined the concepts.

Do not make unrelated changes while waiting for that decision.

---

# 5. High-priority landing experience features

The concept previews should explore the following possibilities.

## LANDING-02 — Interactive progression demonstration

This is one of the strongest possible differentiators for GainPeak.

Develop a small, understandable example of the product's core promise:

**Log training → Understand the result → Know what to do next.**

Potential sequence:

1. The user sees a sample exercise and recent logged sets.
2. A result or scenario can be selected.
3. The interface reveals an accurate Progress, Hold, or Deload recommendation.
4. The recommended next weight or action is shown.
5. The user can inspect a concise explanation.

Requirements:

- Use actual product terminology.
- Ground the example in supported progression rules.
- Clearly distinguish sample data from a real personalized calculation.
- Avoid inventing claims about the app.
- Preserve Free/Pro messaging accuracy.
- Work with mouse, touch, keyboard, and screen readers.
- Provide a useful static version without JavaScript-heavy animation.
- Keep interactions quick and optional.
- Never require users to complete the demo to reach signup.

This should feel like a polished miniature product interaction, not an elaborate advertisement.

## MOTION-01 — Fluid transitions between sections

Use subtle visual continuity rather than abrupt jumps from one isolated content block to another.

Explore:

- CSS gradient blending.
- Soft shape transitions.
- Layered background surfaces.
- Carefully controlled clip paths or masks.
- Reveals tied to content entering the viewport.
- Visual continuity between photography and product screenshots.

Avoid expensive real-time displacement effects, water simulations, or continuously animating SVG filters.

No permanent giant gradient blobs, random radial orbs, or decorative visual noise.

## MOTION-02 — Selective glass treatment

Potential locations:

- Landing-page navigation.
- Floating demonstration controls.
- Select overlays.
- Product-preview framing.

Do not convert the actual app's card system to glass.

Keep the main app's training data on readable, Balanced surfaces.

Respect reduced-transparency accessibility settings and provide opaque fallbacks.

## MOTION-03 — Purposeful microinteractions

Potential candidates:

- Number transitions on milestone or goal counters.
- Short checkmark-draw animation after successful logging.
- Controlled tab/selection-indicator transitions.
- Gentle completion feedback.
- Small state-change animations in interactive marketing demos.

Rules:

- Only animate real state transitions.
- Do not animate every number on first render.
- Never animate weight/rep keyboard entry.
- Never delay an actual save or workout interaction.
- Respect Reduce Motion.
- Avoid misleading completion animations before successful persistence.

## MOTION-04 — Native/web drag and reorder feedback

Audit current Plan Builder reordering.

If existing reordering already feels good, leave it alone.

If it needs polish, consider:

- A slight lift when dragging begins.
- Clear insertion feedback.
- Smooth settling after release.
- Correct keyboard and assistive-technology alternatives.

Preserve current ordering semantics and accessibility.

Do not add complex physics or unnecessary layout movement.

---

# 6. UX-06 — Compact History week pagination

This is the **one remaining confirmed UI refinement** from the owner's recent physical-device review.

The History workout-week pagination currently contains verbose controls:

- `Earlier week`
- `Back to this week`
- `Later week`

The owner dislikes how wordy and crowded this looks on iPhone.

**Replace the visual control treatment while preserving existing pagination functionality.**

Preferred direction:

`‹       Week 3 of 6       ›`

With a smaller date range below the centered label, such as:

`Dec 7–13`

The exact layout can be refined to match Balanced.

Requirements:

- Compact previous/next chevron buttons.
- A useful centered current-page/week indicator.
- Clear disabled states.
- Accessible labels such as “Previous week” and “Next week”.
- Adequate touch targets.
- No crowded wrapping on narrow iPhones.
- A simple way to return to the current week when looking at older weeks.
- Correct behavior across training-block boundaries.
- Clear behavior when no scheduled week is present.
- Consistent styling in light and dark modes.
- Correct pagination state after navigating into a workout and back.

Do not replace explicit paging with scrolling or accumulating Load More.

Do not alter the underlying History data query simply to restyle the controls.

This is approved for implementation without another concept-selection gate.

---

# 7. Recently resolved issues — do not reintroduce

The owner confirmed these were fixed during the major GainPeak implementation:

**UX-04 — Today calendar selected-day spacing**

The selected blue day now has acceptable internal spacing/truncation.

Preserve the corrected design.

**UX-05 — Light-mode segmented control contrast**

The selected History tab is now sufficiently distinct in light mode.

Preserve the improved selected state and the accepted dark-mode appearance.

Do not reopen or substantially alter these components unless another change requires it.

---

# 8. Effects explicitly not requested

Do not spend implementation time on:

- Particle portraits.
- Dither explosions.
- Magnetic letter effects.
- Gravity headlines.
- Text-to-code scrambling.
- Continuous spotlight cursor reveals.
- Excessive animated arrows.
- Rainbow effects.
- Neons.
- Giant radial gradient orbs.
- Generic dot-grid decorations.
- Fake terminal interfaces.
- Fake testimonials.
- Unsupported performance claims.
- Three pricing tiers merely for visual symmetry.
- Constant hover animations on every component.
- Literal liquid distortion over legible text.
- Aggressive carousel blur and perspective.

Do not introduce extra brand colors such as tangerine, pink, or purple.

The approved palette is sufficient.

---

# 9. Performance and accessibility standards

Motion must remain fast, accessible, and technically appropriate.

Prefer lightweight browser-native CSS transitions and existing animation tools.

Only introduce a new animation dependency if a specific approved effect truly requires it.

For browser animations:

- Prefer `transform` and `opacity` where practical.
- Avoid unnecessary layout thrashing.
- Avoid continuously animating large blur filters.
- Avoid loading large animation libraries on initial render unnecessarily.
- Lazy-load nonessential interactive demonstrations.
- Avoid scroll-jacking.
- Do not hijack native scrolling.
- Do not pin visitors through long forced animation sequences.
- Preserve functional navigation when JavaScript is disabled where practical.
- Honor `prefers-reduced-motion`.
- Honor contrast and forced-colors preferences.
- Make all demos keyboard accessible.
- Keep focus visibility and screen reader announcements correct.

For native:

- Respect iOS Reduce Motion and Reduce Transparency.
- Avoid blocking the JS thread with unnecessary animation work.
- Prefer native-friendly animation patterns already supported by the app.
- Do not introduce excessive haptic feedback.
- Never delay set logging, workout completion, or navigation behind animation.

Evaluate performance on mobile, not just desktop.

Ensure effects degrade gracefully on less capable devices.

---

# 10. Separate application from landing-page scope

## Public landing page

Allowed to be more expressive.

Primary goals:

- Emotional impact.
- Strong product differentiation.
- Clear storytelling.
- Interactive proof.
- Smooth visual transitions.
- Conversion.

## GainPeak web application

Allowed:

- Better feedback after real actions.
- Subtle selection transitions.
- Minimal number animations where meaningful.
- Useful reorder motion.

Not allowed:

- Decorative motion on every card.
- Large photographic backgrounds behind training data.
- Unnecessary performance cost.
- Reduced legibility.

## Native iPhone application

Keep the Balance-approved visual structure.

Allowed:

- Small successful-save confirmations.
- Better drag and swipe feedback.
- Small completion-state refinements.
- The approved History pager improvement.

Not allowed:

- Flashy UI.
- Repeated bouncing indicators.
- Animation interfering with workout logging.
- Widespread new glass surfaces.
- Changes to navigation or data behavior merely for visual interest.

---

# 11. Implementation workflow after owner concept approval

After the owner selects the landing concept, implement only the approved direction and the independently approved UX-06 correction.

Suggested organization:

### Phase 1 — Preview and design selection

- Build three interactive concept previews.
- Validate visual identity.
- Test mobile/desktop.
- Explain performance tradeoffs.
- Obtain owner choice.

**Stop at the owner selection gate.**

### Phase 2 — History refinement

- Implement compact week pagination.
- Preserve existing paging logic.
- Verify light/dark, accessibility, and narrow screens.
- Submit reviewable PR to staging.

This phase can proceed independently once standard repository review gates are satisfied.

### Phase 3 — Approved landing implementation

After explicit approval:

- Implement the chosen concept or selected hybrid.
- Preserve current landing content and product accuracy.
- Integrate motion with the existing photography and screenshots.
- Implement or reuse the approved interactive demo.
- Ensure all CTAs remain functional.
- Test mobile performance and fallbacks.

### Phase 4 — Approved microinteractions

Implement only those selected by the owner or justified by the approved design preview.

Keep changes reviewable and minimal.

### Phase 5 — Regression and handoff

Run relevant tests and visual checks.

Record:

- Changed screens and components.
- Motion behavior.
- Reduced-motion behavior.
- Performance results.
- Any library added and why.
- Remaining limitations.
- Staging PRs/commits.
- Focused owner testing instructions.

Do not initiate Production promotion.

---

# 12. Testing requirements

Validate applicable:

- Lint.
- Typecheck.
- Unit tests.
- Component tests.
- E2E navigation.
- Visual regression.
- Responsive behavior.
- Accessibility.
- Reduced Motion.
- Reduced Transparency.
- Keyboard navigation.
- Screen reader semantics.
- Performance.
- Real-app interaction behavior.

For the History pager, cover:

- Previous and next.
- First/last available weeks.
- Current-week return.
- Training-block changes.
- Narrow display.
- Screen-reader labels.
- Light and dark modes.

For the landing demos and effects, cover:

- Touch.
- Mouse.
- Keyboard.
- Reduced motion.
- Missing JavaScript or unsupported effects.
- Slow device behavior.
- Small and wide screens.
- Functional CTAs.
- Accurate sample workout/progression data.

Avoid replacing real product captures with generated UI images.

---

# 13. Final report requirements

At the **first checkpoint**, report:

1. The three landing concept names and exact preview locations.
2. What differentiates each.
3. The performance/accessibility approach.
4. A recommended concept or hybrid.
5. Any implementation complexity or risk.
6. The status of UX-06.
7. Confirmation that the accepted staging landing page has not yet been replaced.
8. Any genuine blockers.

**Wait for the owner's concept selection before implementing the final landing experience.**

At the **final checkpoint**, after approval and integration, report:

1. Approved design implemented.
2. PR links and staging commits.
3. History pager result.
4. Landing page and app interaction changes.
5. Accessibility and performance checks.
6. Test results.
7. Exact owner acceptance steps.
8. Outstanding issues.
9. Confirmation that Production was untouched.

---

# 14. Definition of done

The work succeeds when:

- The owner can compare three meaningful interactive landing concepts.
- GainPeak's existing brand identity is preserved.
- The selected experience feels premium, calm, fluid, and distinctive.
- The landing page is more engaging without becoming gimmicky.
- Product demos show real or accurately labeled sample functionality.
- History week paging is compact and readable.
- Motion is purposeful, performant, and accessible.
- Existing workout and training functionality is unchanged.
- No Production systems are modified.
- The owner approves the finished staging experience.

## Start now

Read the current repository and the approved Balanced/GainPeak design references.

**Build the three interactive landing-page concepts and implement the independent UX-06 History pager refinement.**

Do not replace the current landing page until the owner has reviewed and selected a concept.

Do not treat this as permission to rewrite GainPeak's design system.

**Deliver the first checkpoint with functioning previews, a recommended direction, and the compact History pager ready for owner review.**
